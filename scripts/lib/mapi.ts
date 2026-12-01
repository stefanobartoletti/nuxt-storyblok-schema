// Shared by the Management API scripts (`space:setup`): the target space, the
// token, and a small request helper. Run through `jiti` (see the scripts in package.json).

import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'

const MAPI_HOSTS: Record<string, string> = {
  eu: 'https://mapi.storyblok.com/v1',
  us: 'https://api-us.storyblok.com/v1',
  ca: 'https://api-ca.storyblok.com/v1',
  ap: 'https://api-ap.storyblok.com/v1',
  cn: 'https://app.storyblokchina.cn/v1',
}

if (existsSync('.env')) {
  process.loadEnvFile('.env')
}

export const args = process.argv.slice(2)
export const flag = (name: string) => args.includes(`--${name}`)
export function option(name: string) {
  const index = args.indexOf(`--${name}`)
  return index === -1
    ? undefined
    : args[index + 1]
}

export const space = option('space') || process.env.STORYBLOK_SPACE_ID
if (!space) {
  throw new Error('No space: set STORYBLOK_SPACE_ID in .env or pass --space <id>.')
}

/** The Storyblok CLI's own login (`npx storyblok login`), or a personal access token. */
function credentials() {
  if (process.env.STORYBLOK_PERSONAL_ACCESS_TOKEN) {
    return { token: process.env.STORYBLOK_PERSONAL_ACCESS_TOKEN, region: process.env.STORYBLOK_REGION || 'eu' }
  }
  const file = join(homedir(), '.storyblok', 'credentials.json')
  if (existsSync(file)) {
    const entry = Object.values(JSON.parse(readFileSync(file, 'utf8')) as Record<string, { password: string, region?: string }>)[0]
    if (entry?.password) {
      // The space's region (.env) decides the API host, not the login's
      return { token: entry.password, region: process.env.STORYBLOK_REGION || entry.region || 'eu' }
    }
  }
  throw new Error('Not logged in: run `npx storyblok login`, or set STORYBLOK_PERSONAL_ACCESS_TOKEN.')
}

const { token, region } = credentials()
const base = `${MAPI_HOSTS[region] ?? MAPI_HOSTS.eu}/spaces/${space}`

/** A Management API request, retried on rate limits. */
export async function mapi<T = any>(path: string, init: { method?: string, body?: unknown } = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${base}${path}`, {
      method: init.method ?? 'GET',
      headers: { 'Authorization': token, 'Content-Type': 'application/json' },
      body: init.body === undefined
        ? undefined
        : JSON.stringify(init.body),
    })
    if (response.status === 429 && attempt < 5) {
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)))
      continue
    }
    if (!response.ok) {
      throw new Error(`${init.method ?? 'GET'} ${path}: ${response.status} ${await response.text()}`)
    }
    const text = await response.text()
    return (text
      ? JSON.parse(text)
      : {}) as T
  }
}

/** Every page of a list endpoint. */
export async function mapiAll<T = any>(path: string, key: string): Promise<T[]> {
  const all: T[] = []
  for (let page = 1; ; page++) {
    const separator = path.includes('?')
      ? '&'
      : '?'
    const data = await mapi<Record<string, T[]>>(`${path}${separator}per_page=100&page=${page}`)
    all.push(...(data[key] ?? []))
    if ((data[key] ?? []).length < 100) {
      return all
    }
  }
}

export async function confirm(question: string) {
  if (flag('yes')) {
    return true
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question(`${question} [y/N] `)
  rl.close()
  return /^y(?:es)?$/i.test(answer.trim())
}
