// pnpm space:setup [--space <id>] [--publish] [--dry-run] [--yes]
//
// Prepares a new Storyblok space for this project, in one step:
// - pushes the schema in `cms/src/schemaTypes/`: creates the blocks, and replaces the
//   space's sample `page` block with this project's;
// - deletes Storyblok's sample `Home` story and the sample blocks `teaser`, `grid` and
//   `feature`, if nothing else uses them;
// - sets the Visual Editor's default preview URL to `https://localhost:3000/` (for
//   `pnpm dev`), while it's still Storyblok's quickstart URL;
// - loads the demo content in `cms/demo/`, if the space has no content yet. Stories land as
//   drafts; `--publish` publishes them too (development-mode spaces allow 3 publishes a day,
//   so leave it off there and preview with STORYBLOK_VERSION=draft).
// Lists every change and asks first.
//
// Safe on a space that isn't new: when its schema differs from the code in any other way
// (a changed block other than the sample `page`), it stops, and those changes go through
// `pnpm schema:diff` and `pnpm schema:push`, with their usual review.

import { spawnSync } from 'node:child_process'
import { stripVTControlCharacters } from 'node:util'

import { hasDemo, loadDemo } from '../demo/load'
import { confirm, flag, mapi, mapiAll, space } from '../lib/mapi'

const SCHEMA_ENTRY = './cms/src/schemaTypes/index.ts'
const SAMPLE_BLOCKS = ['teaser', 'grid', 'feature']
const STORYBLOK_PREVIEW_URL = 'https://quickstart.me.storyblok.com/'
const LOCAL_PREVIEW_URL = 'https://localhost:3000/'

interface Component { id: number, name: string, schema?: Record<string, unknown> }
interface StoryListItem { id: number, name: string, full_slug: string }

const schemaPush = (...extra: string[]) => spawnSync(
  'pnpm',
  [
    'exec',
    'storyblok',
    'schema',
    'push',
    SCHEMA_ENTRY,
    '--space',
    space!,
    ...extra,
  ],
  {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  },
)

// --- Schema: what a push would change ---------------------------------------------------
const preview = schemaPush('--dry-run')
const output = stripVTControlCharacters(`${preview.stdout}${preview.stderr}`)
const summary = output.match(/Summary:[^\n]*/)?.[0]
if (preview.status !== 0 || !summary) {
  console.error(output)
  console.error('Could not preview the schema push (above). Nothing was changed.')
  process.exit(1)
}
const toCreate = Number(summary.match(/(\d+) to create/)?.[1] ?? 0)
const toUpdate = [
  ...output.matchAll(/^\s*~\s+(\S+)\s+\(update\)/gm),
].map(match => match[1])

// The one update allowed: the sample `page` (its `body` field), which this project's `page`
// replaces. Any other difference means the space already has a schema of its own.
const components = await mapiAll<Component>('/components', 'components')
const spacePage = components.find(component => component.name === 'page')
const isSamplePage = !!spacePage?.schema && 'body' in spacePage.schema && !('sections' in spacePage.schema)
const unexpected = toUpdate.filter(name => !(name === 'page' && isSamplePage))
if (unexpected.length) {
  console.error(`Space ${space} already has a schema that differs from the code (changed: ${unexpected.join(', ')}).`)
  console.error('That isn\'t a new space: review and push those changes with `pnpm schema:diff` and `pnpm schema:push`.')
  process.exit(1)
}
const replacePage = toUpdate.includes('page')

// --- Storyblok's samples ----------------------------------------------------------------
// The sample Home: the `home` story still built on the sample blocks.
const sampleUsers = new Map<string, StoryListItem[]>()
for (const name of SAMPLE_BLOCKS) {
  if (components.some(component => component.name === name)) {
    sampleUsers.set(name, await mapiAll<StoryListItem>(`/stories?contain_component=${name}`, 'stories'))
  }
}
const sampleHome = [
  ...sampleUsers.values(),
].flat().find(story => story.full_slug === 'home')

const blocksToDelete: Component[] = []
const blocksInUse: string[] = []
for (const [name, users] of sampleUsers) {
  const others = users.filter(story => story.id !== sampleHome?.id)
  if (others.length) {
    blocksInUse.push(`${name} (used by ${others.map(story => story.full_slug).join(', ')})`)
  }
  else {
    blocksToDelete.push(components.find(component => component.name === name)!)
  }
}

// The demo goes into an empty space only: `stories push` matches by slug and would overwrite
// existing stories. The sample Home doesn't count, it's deleted first.
const stories = await mapiAll<StoryListItem>('/stories', 'stories')
const content = stories.filter(story => story.id !== sampleHome?.id)
const seedDemo = hasDemo() && !content.length

const { space: settings } = await mapi<{ space: { domain?: string } }>('')
// Only replace Storyblok's own placeholder: a preview URL someone chose stays.
const setPreviewUrl = !settings.domain || settings.domain === STORYBLOK_PREVIEW_URL

// --- Report -----------------------------------------------------------------------------
if (!toCreate && !replacePage && !sampleHome && !blocksToDelete.length && !setPreviewUrl && !seedDemo) {
  console.log(`Space ${space} is already set up: nothing to change.`)
  if (blocksInUse.length) {
    console.log(`Sample blocks kept because content uses them: ${blocksInUse.join('; ')}`)
  }
  process.exit(0)
}

console.log(`\nSpace ${space}: changes to set it up.\n`)
if (toCreate || replacePage) {
  console.log(`  - push the schema: ${[
    toCreate && `create ${toCreate} items`,
    replacePage && 'replace the sample "page" block',
  ].filter(Boolean).join(', ')} (\`pnpm schema:diff --space ${space}\` lists them)`)
}
if (setPreviewUrl) {
  console.log(`  - set the Visual Editor's default preview URL to "${LOCAL_PREVIEW_URL}" (now "${settings.domain || 'none'}")`)
}
if (sampleHome) {
  console.log(`  - delete the sample story "${sampleHome.name}" (/home, built on the sample blocks)`)
}
for (const component of blocksToDelete) {
  console.log(`  - delete the sample block "${component.name}"`)
}
if (seedDemo) {
  console.log(`  - load the demo content from cms/demo/, ${flag('publish')
    ? 'published'
    : 'as drafts'}`)
}
else if (hasDemo()) {
  console.log(`\nThe demo content isn't loaded: the space already has stories (${content.slice(0, 3).map(story => story.full_slug).join(', ')}${content.length > 3
    ? ', …'
    : ''}).`)
}
if (blocksInUse.length) {
  console.log(`\nSample blocks kept because content uses them: ${blocksInUse.join('; ')}`)
}
if (flag('dry-run')) {
  console.log('\nDry run: nothing was changed.')
  process.exit(0)
}
if (!(await confirm('\nApply these changes?'))) {
  console.log('Cancelled: nothing was changed.')
  process.exit(0)
}

// --- Apply ------------------------------------------------------------------------------
if (toCreate || replacePage) {
  // `--no-migrations`: replacing the sample `page` is a breaking change, and without it the
  // CLI asks whether to scaffold migrations, which with no terminal attached ends the push
  // without applying anything, and without an error.
  const push = schemaPush('--no-migrations')
  const pushed = (await mapiAll<Component>('/components', 'components')).some(component => component.name === 'blog-post')
  if (push.status !== 0 || !pushed) {
    console.error(stripVTControlCharacters(`${push.stdout}${push.stderr}`))
    console.error('The schema push failed (above): nothing else was changed.')
    process.exit(1)
  }
  console.log('Schema pushed.')
}
// If this fails, stop before deleting anything, so a re-run after setting it by hand picks
// up from here.
if (setPreviewUrl) {
  try {
    await mapi('', {
      method: 'PUT',
      body: {
        space: { domain: LOCAL_PREVIEW_URL },
      },
    })
  }
  catch (error) {
    console.error(`\nCould not set the preview URL (${error instanceof Error
      ? error.message
      : error}).`)
    console.error(`Set it by hand: Settings → Visual Editor → default environment → "${LOCAL_PREVIEW_URL}". Then run this again.`)
    process.exit(1)
  }
}
// The sample Home first: once it's gone, nothing uses the sample blocks.
if (sampleHome) {
  await mapi(`/stories/${sampleHome.id}`, { method: 'DELETE' })
}
for (const component of blocksToDelete) {
  await mapi(`/components/${component.id}`, { method: 'DELETE' })
}

if (seedDemo) {
  await loadDemo(flag('publish'))
}

console.log(`\nSpace ${space} is set up.${seedDemo
  ? ` The demo content is loaded${flag('publish')
    ? ''
    : ' as drafts: set STORYBLOK_VERSION="draft" in .env to see it'}. The posts titled "[Demo]" are examples: delete them when you no longer need them.`
  : ''}`)
