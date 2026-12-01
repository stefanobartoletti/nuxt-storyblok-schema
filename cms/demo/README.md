# Demo content

Sample content for a new Storyblok space, loaded by `pnpm space:setup` when the space is
still empty. It has two parts:

- **Base content**: what the site needs to run: the home, about and blog pages, the site
  settings (`config/site-config`) and the folders. Edit it, don't delete it.
- **[Demo] posts**: the blog posts titled "[Demo]" and tagged `demo`, with their images in
  the `Demo` asset folder. Delete them in Storyblok when you no longer need them.

Once loaded, edit the content in Storyblok, not here. `pnpm demo:check` validates these
files against the schema, so a renamed or removed field fails there rather than on the next
setup. When a project no longer needs them, this folder can be deleted.

Images are from [Unsplash](https://unsplash.com/license) via [Lorem Picsum](https://picsum.photos),
by Davide Ragusa, Jonas Eriksson, Sebastien Gabriel, Kimberly Richards, Ruxandra Mateiu and
Danka & Peter.
