# Nuxt + Storyblok: schema as code

A minimal Nuxt site that defines its whole Storyblok schema in TypeScript and pushes it to the space with the Storyblok CLI, instead of building components by hand in the Storyblok UI. The same definitions also give the frontend fully typed content, so a block's Vue component knows its fields.

The frontend is deliberately minimal: just enough templating to show each CMS feature.

## What's inside

**Content types**

- `page`: the default content type every Storyblok space ships with, redefined here. It has a `sections` field for the page builder, plus an SEO tab.
- `blog-post`: title, a single rich text `content` field, cover image, publication date, summary and an SEO tab.
- `settings`: a singleton story, at `config/site-config`, for the site title, main navigation and footer links.

**Sections** (page builder): `section-hero`, `section-cards` and `section-latest-posts`. The latest posts section queries blog posts by content type. With its limit left empty it lists every post, so it also works as the blog index.

**Components** (nested blocks): `button`, `card` and `nav-link`.

**Shared field group:** `seoMeta` is one tab plus its fields, spread into every routable content type.

## How the schema works

```
cms/src/schemaTypes/
├── index.ts           # Registry: every block, and the entry point for `schema push`
├── lib.ts             # Block folders, icon colours, rich text toolbar
├── fieldGroups/       # Fields reused across blocks (seoMeta)
├── documents/         # Routable content types (page, blog-post)
├── sections/          # Page-builder sections
├── components/        # Blocks nested inside sections
└── singletons/        # One-off stories (settings)
```

- Each block is a `defineBlock(...)` with `defineField(...)` entries, from [`@storyblok/schema`](https://www.npmjs.com/package/@storyblok/schema).
- A `bloks` field lists its allowed blocks with `allow: [...]`, which does two things. In Storyblok it restricts what editors can insert. In TypeScript it narrows the delivered type, so a hero's `buttons` is typed as `Content<'button'>[]` rather than an untyped array.
- `shared/index.ts` holds `ROUTABLE_DOCUMENT_TYPES`, which both sides read:
  - the schema uses it to limit link fields to stories that have a URL;
  - the catch-all route uses it to return a 404 for everything else, such as `/config/site-config`.
- `app/utils/cmsFragments.ts` derives `Content<'block-name'>` from the schema. Every component types its `blok` prop with it, so a renamed or removed field is a type error rather than a blank spot on the page.

### Workflow

```sh
pnpm schema:typecheck                # check the definitions
pnpm schema:diff                     # dry run: show what would change in the space
pnpm schema:push                     # apply it
pnpm schema:push --delete            # also delete blocks no longer in the registry
```

To add a block:

1. Define it in the right folder.
2. Register it in `index.ts`.
3. Add it to the `allow` list of the field that should contain it.
4. Create the matching component under `app/components/global/`. Nuxt's `global/` naming convention maps block names to component names: `section/Hero.vue` becomes `SectionHero`, which is the component that renders `section-hero`.

## Getting started

1. Install dependencies: `pnpm install`
2. Copy `.env.example` to `.env` and fill in the space ID, a preview access token and the region. Use a new space.
3. Log in to the CLI and set up the space:

   ```sh
   pnpm storyblok login
   pnpm space:setup
   ```

   It lists what it will change and asks first: it pushes the schema, replacing Storyblok's sample `page` block, deletes the sample Home story and the `teaser`, `grid` and `feature` blocks, sets the Visual Editor's preview URL to `https://localhost:3000/`, and loads the [demo content](#demo-content) as drafts. `--dry-run` only lists the changes.

4. Generate a local certificate. The Visual Editor needs HTTPS, and this step needs [mkcert](https://github.com/FiloSottile/mkcert) installed:

   ```sh
   pnpm mkcert
   ```

5. Start the dev server with `pnpm dev`, and open any story in Storyblok to edit it in the Visual Editor.

`space:setup` is safe to run on a space that already has content or a schema of its own: it stops if the schema differs from the code in any other way than Storyblok's samples, never deletes a sample block that content still uses, keeps a preview URL someone already set, and loads the demo only into an empty space.

## Demo content

`cms/demo/` holds content for a new space, so every block is in use from the first `pnpm dev`. It has two parts:

- **Base content**: the home, about and blog pages, the site settings and the folders. The site needs it to run: edit it, don't delete it.
- **[Demo] posts**: the blog posts titled "[Demo]" and tagged `demo`, with their images in the `Demo` asset folder. Each one explains a feature of the starter. Delete them in Storyblok when you no longer need them.

`space:setup` loads it as drafts, which `STORYBLOK_VERSION="draft"` shows. `pnpm space:setup --publish` publishes it too, but a space in development mode allows only 3 publishes a day.

`pnpm demo:check` validates `cms/demo/` against the schema, offline. Once the content is loaded, the folder can be deleted.

## Notes

- **Component registration:** blocks resolve to components by Nuxt's `global/` naming, so `global/section/Hero.vue` becomes `SectionHero`, which renders `section-hero`. The Storyblok module's own `componentsDir` is off because it would flatten that name to `Hero`.
- **`allow` on `bloks` fields:** besides restricting the editor, it types the field. A field declared without it is an untyped array.
- **`asBlok()`:** the SDK's blok type has no `null`, but the API returns `null` for empty fields. The cast only reconciles the types.
- **`button`:** rendered by `ButtonLink.vue`, because `<StoryblokComponent>` would resolve the name `button` to the native element.
- **Rich text links:** the default renderer emits story links as relative hrefs ([monoblok#146](https://github.com/storyblok/monoblok/issues/146)), so `RichtextLink.vue` routes them like `resolveLink`.
- **Look:** the design tokens (two typefaces, six colours) and the button and rich text styles are in `app/assets/css/main.css`. [`@nuxt/fonts`](https://fonts.nuxt.com) downloads Bricolage Grotesque and Source Serif 4 from Google Fonts at build time and serves them with the site, so visitors' browsers never contact Google.
- **Accessibility checker:** [`@storyblok/accessibility-checker`](https://www.storyblok.com/docs/libraries/js/accessibility-checker) answers the Visual Editor's **A11y** tab (open a story, **A11Y**, **Check story**) with axe-core findings, linked to their block. `app/plugins/storyblok-accessibility-checker.client.ts` loads it on `draft` builds only, and axe-core only downloads when a check runs. Findings cover the whole page, layout included, and every editor in the space sees them. To drop it, delete the plugin and `pnpm remove @storyblok/accessibility-checker`.
- **`STORYBLOK_VERSION`:** read at build time. To change it on an already-built server, set `NUXT_PUBLIC_STORYBLOK_VERSION`.

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` | Dev server, over HTTPS |
| `pnpm build` / `pnpm generate` | SSR build or static build |
| `pnpm typecheck` | Type-check the Nuxt app and the schema |
| `pnpm lint` / `pnpm lint:fix` | Lint, or lint and auto-fix |
| `pnpm schema:diff` / `pnpm schema:push` | Compare the schema with the space, or apply it |
| `pnpm space:setup` | Set up a new space: schema, preview URL and demo content |
| `pnpm demo:check` | Validate the demo content against the schema |
| `pnpm mkcert` | Generate the local HTTPS certificate |
