// Used by `space:setup`: loads `cms/demo/` (the folder tree, pages, settings, [Demo] posts and
// their images) into the space, through the Storyblok CLI.

import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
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
    cli('stories', 'push', '--space', space!, '--from', 'demo', '--path', work, ...(publish
      ? ['--publish']
      : []))
  }
  finally {
    rmSync(work, { recursive: true, force: true })
  }
}
