// Used by `space:setup`: loads `cms/demo/` (the folder tree, pages, settings, [Demo] posts and
// their images) into the space, through the Storyblok CLI.

import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { space } from '../lib/mapi'
import { reuseExistingAssets } from './assets'

const DEMO = resolve('cms/demo')
export const hasDemo = () => existsSync(join(DEMO, 'stories'))

const cli = (...command: string[]) => {
  const result = spawnSync('pnpm', ['exec', 'storyblok', ...command], { stdio: 'inherit' })
  if (result.status !== 0) {
    throw new Error(`storyblok ${command[0]} ${command[1]} failed`)
  }
}

/**
 * Points rich text images at the uploaded copies. `stories push` maps asset fields through
 * the asset manifest, but not the `src` of an image inside rich text, which would keep
 * pointing at the space the demo was made in.
 */
function mapRichtextImages(work: string) {
  const manifest = join(work, 'assets/demo/manifest.jsonl')
  if (!existsSync(manifest)) {
    return
  }
  const assets = new Map<string, { id: number, filename: string }>()
  for (const line of readFileSync(manifest, 'utf8').split('\n').filter(Boolean)) {
    const entry = JSON.parse(line)
    assets.set(entry.old_filename, { id: entry.new_id, filename: entry.new_filename })
  }

  const visit = (node: any) => {
    if (Array.isArray(node)) {
      node.forEach(visit)
    }
    else if (node && typeof node === 'object') {
      const asset = node.type === 'image' && assets.get(node.attrs?.src)
      if (asset) {
        node.attrs.id = asset.id
        node.attrs.src = asset.filename
      }
      Object.values(node).forEach(visit)
    }
  }
  const dir = join(work, 'stories/demo')
  for (const file of readdirSync(dir).filter(name => name.endsWith('.json'))) {
    const story = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    visit(story.content)
    writeFileSync(join(dir, file), JSON.stringify(story))
  }
}

/** Uploads the images, then creates the stories (and publishes them, with `publish`). */
export async function loadDemo(publish: boolean) {
  // The CLI reads `<path>/{stories,assets,components}/<source>/` and writes manifests there,
  // so it works on a temporary copy, under the source name `demo`.
  const work = mkdtempSync(join(tmpdir(), 'storyblok-demo-'))
  try {
    cpSync(join(DEMO, 'stories'), join(work, 'stories/demo'), { recursive: true })
    cpSync(join(DEMO, 'assets'), join(work, 'assets/demo'), { recursive: true })

    // `stories push` checks the content against the space's components.
    cli('components', 'pull', '--space', space!, '--path', work, '--separate-files')
    renameSync(join(work, 'components', space!), join(work, 'components/demo'))
    if (!readdirSync(join(work, 'components/demo')).some(file => file.startsWith('blog-post'))) {
      throw new Error(`Space ${space} has no blog-post block: the schema push didn't go through.`)
    }

    // `assets push` uploads whatever it's given, every time: reuse what's already there.
    const { reused, total } = await reuseExistingAssets(join(work, 'assets/demo'))
    if (reused) {
      console.log(`Reused ${reused} images already in the space, uploading ${total - reused}.`)
    }
    cli('assets', 'push', '--space', space!, '--from', 'demo', '--path', work, '--target', 'space')
    mapRichtextImages(work)
    cli('stories', 'push', '--space', space!, '--from', 'demo', '--path', work, ...(publish
      ? ['--publish']
      : []))
  }
  finally {
    rmSync(work, { recursive: true, force: true })
  }
}
