// Used by `space:setup`: reuses the demo's images that are already in the space, say from
// a run that stopped halfway, instead of uploading them again.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'

import { mapi, mapiAll } from '../lib/mapi'

/**
 * Takes the images already in the space out of the upload, matched by file name, and writes
 * their manifest entries (demo id and URL → existing id and URL), so `stories push` points
 * the stories at the existing copies. Same for the `Demo` asset folder. Returns how many
 * images were reused, out of how many.
 */
export async function reuseExistingAssets(dir: string) {
  const remote = await mapiAll<{ id: number, filename: string, short_filename: string }>('/assets', 'assets')
  const byName = new Map<string, { id: number, filename: string }>()
  for (const asset of remote) {
    if (!byName.has(asset.short_filename)) {
      byName.set(asset.short_filename, asset)
    }
  }

  const files = readdirSync(dir).filter(name => name.endsWith('.json'))
  const entries: string[] = []
  for (const file of files) {
    const meta = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    const match = byName.get(meta.short_filename)
    if (match) {
      entries.push(JSON.stringify({
        old_id: meta.id,
        new_id: match.id,
        old_filename: meta.filename,
        new_filename: match.filename,
      }))
      rmSync(join(dir, file))
      rmSync(join(dir, file.replace(/\.json$/, extname(meta.short_filename))), { force: true })
    }
  }
  if (entries.length) {
    writeFileSync(join(dir, 'manifest.jsonl'), `${entries.join('\n')}\n`)
  }

  // An existing root folder with the same name is updated instead of created again.
  const remoteFolders = (await mapi<{ asset_folders: { id: number, name: string, parent_id: number | null }[] }>('/asset_folders')).asset_folders
  const folderDir = join(dir, 'folders')
  const folderEntries: string[] = []
  for (const file of existsSync(folderDir)
    ? readdirSync(folderDir).filter(name => name.endsWith('.json'))
    : []) {
    const folder = JSON.parse(readFileSync(join(folderDir, file), 'utf8'))
    const match = remoteFolders.find(entry => entry.name === folder.name && !entry.parent_id)
    if (match) {
      folderEntries.push(JSON.stringify({ old_id: folder.id, new_id: match.id }))
    }
  }
  if (folderEntries.length) {
    mkdirSync(folderDir, { recursive: true })
    writeFileSync(join(folderDir, 'manifest.jsonl'), `${folderEntries.join('\n')}\n`)
  }

  return { reused: entries.length, total: files.length }
}
