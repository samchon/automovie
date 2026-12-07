# Website

`@automovie/website` is the public Next.js site exported to static files. It shows the packages and owns none of their behavior. Shared scenes, archetype metadata, playground compositions and scene checks belong to `@automovie/gallery`, and a take failure, wrong motion or missing archetype belongs to its product package. [DESIGN.md](DESIGN.md) owns the layouts and visual rules.

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation. Describe Evidence as linking selected requirements to their answers. Show motions, archetypes and scene studies as typed actions composing into a take.

State only what the repository does. Take each command, file path, option, diagnostic and number from the source or a run. Show real output, or mark an excerpt as abridged and say whose numbers it shows. Leave out what a release does not ship, and show people only as the polygon man.

Link to a rule a package owns, in its JSDoc, reference page or `/api/` entry, instead of restating it. Write every page, label and doc under [documentation](../.agents/skills/prompting/documentation.md); a landing page may use short headlines, but each sentence still makes one plain claim.

## Pages

Show a card or a player from a baked take, never by planning a take in the browser while the visitor waits. A page reads `BakedManifest` while it is exported and falls back to the take worker only for a take never baked. Compute in the page only what the visitor asks for, such as another take or a playground composition.

A scene that plays must bake. The bake exits 1 when the packages refuse one, so fix the scene record or mark it `refusedUntil` in the same change.

The guide in `src/content/docs/` tells the filmmaker what to do, what happens and why. The reference in `src/content/reference/` gives whoever writes against the packages the commands, configuration, formats and APIs. Split a page that mixes the two, linking the guide to the reference.

| Change | Place |
| --- | --- |
| A guide page | `src/content/docs/`, listed in its folder's `_meta.ts` |
| A reference page | `src/content/reference/`, listed in its folder's `_meta.ts` |
| A scene study | `../gallery/src/scenes/data/`, listed in `../gallery/src/scenes/SCENES.ts` |
| An archetype producer | Its ID in `../gallery/src/archetypes/ArchetypeRegistry.ts` |
| Pre-export checks and baking | `build/` |

Import packages only by their roots; `build/imports.ts` refuses subpaths and source traversal except its listed definition leaves. After a change to the archetypes export map, run `generate:archetype-family-exports` to refresh `../gallery/src/archetypes/ArchetypeFamilyExports.generated.ts`; `check` fails while the generated file is stale.

## Verify

Verify on the production build, because the dev server compiles the packages for minutes and serves what the export does not. Root `pnpm test:unit` skips `website/src/`; run each script from `website/` or with `pnpm --filter @automovie/website <script>`:

1. `test`, for `website/src/**/*.test.ts` unit suites
2. `typecheck`
3. `build`, for the pre-export checks, the bake and the bundle check
4. `smoke`, which opens every case in a headless browser
5. `scenes`, to check played scene contacts and refusals in Node
6. `shots --full --scroll` at 1440 and 390 px
   - Check both themes and reduced motion.
7. `posters`, to inspect the take stills

Judge the screenshots under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and [DESIGN.md](DESIGN.md).
