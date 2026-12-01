// pnpm demo:check
//
// Offline: validates every story in `cms/demo/` against the code schema, so a renamed or
// removed block or field fails here (and in CI) instead of on the next `space:setup`.
// Passes when the project no longer ships `cms/demo/`.

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { validateStory } from '@storyblok/schema'

import { schema } from '../../cms/src/schemaTypes'

const dir = 'cms/demo/stories'
if (!existsSync(dir)) {
  console.log('No cms/demo/ folder: nothing to check.')
  process.exit(0)
}

let checked = 0
const problems: string[] = []
for (const file of readdirSync(dir).filter(name => name.endsWith('.json'))) {
  const story = JSON.parse(readFileSync(join(dir, file), 'utf8'))
  // A folder's content matches no block, so `stories push` rejects any field in it
  if (story.is_folder) {
    if (Object.keys(story.content ?? {}).length) {
      problems.push(`${story.full_slug}: a folder's content must be empty`)
    }
    continue
  }
  checked++
  for (const issue of validateStory(story, schema).issues ?? []) {
    problems.push(`${story.full_slug}: ${issue.path.join('.')}: ${issue.message}`)
  }
}

if (problems.length) {
  console.error(`Demo content doesn't match the schema (${problems.length} problems):`)
  problems.forEach(problem => console.error(`  - ${problem}`))
  process.exit(1)
}
console.log(`Demo content matches the schema (${checked} stories).`)
