# Website

`@automovie/website` is the public Next.js site exported to static files: the guide, the reference, the TypeDoc API, the gallery, scenes, motions, archetypes and the playground. [DESIGN.md](DESIGN.md) owns the layouts and visual rules, and [package scripts](package.json) list the local commands.

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation. Describe Evidence as linking selected requirements to their answers. Show motions, archetypes and scene studies through examples of typed actions composing into a take.

State only what the repository does. Take a command, a file path, an option, a diagnostic or a number from the source or a run. Show real output, or mark an excerpt as abridged and say whose numbers it shows. Leave out what a release does not ship, and describe people only as the polygon man.

Write every page, label and doc under [documentation](../.agents/skills/documentation/SKILL.md). A landing page may use short headlines, but each sentence still makes one plain claim.

## Boundaries

The site shows the packages; it owns none of their behavior. A take that fails to bake, a wrong motion or a missing archetype is fixed in its package. A rule the product owns stays in its package's JSDoc or reference page, and the docs link to it rather than restate it. `build/imports.ts` refuses package subpaths and source traversal except its listed definition leaves.

## Building a page

Show a card or a player from a baked take, never by planning a take in the browser while the visitor waits. A page reads `BakedManifest` while it is exported and falls back to the take worker only when a take was never baked. Compute in the page only what the visitor asks for, such as another take or a playground composition.

A scene that plays must bake. The bake exits 1 when the packages refuse one, so the scene record is fixed or marked `refusedUntil` in the same change.

The documentation is two trees, each with a `_meta.ts` per folder. The guide in `src/content/docs/` serves the person who makes a film: what to do, what happens and why. The reference in `src/content/reference/` serves whoever writes against the packages: commands, configuration, formats and APIs. A page that mixes the two is split, the guide linking to the reference for the details.

The API at `/api/` is TypeDoc's output over every library package, regenerated each build. A page links an export's entry there rather than restating its type.

## Where things go

| Change | Place |
| --- | --- |
| A guide page | `src/content/docs/`, listed in the folder's `_meta.ts` |
| A reference page | `src/content/reference/`, listed in `_meta.ts` |
| A scene study | `src/scenes/data/`, listed in `src/scenes/SCENES.ts` |
| An archetype producer | Its id in `src/archetypes/ArchetypeRegistry.ts` |
| Pre-export checks and baking | `build/` |

After a change to the archetypes export map, run `pnpm --filter @automovie/website generate:archetype-family-exports`; `check` fails while `src/archetypes/ArchetypeFamilyExports.generated.ts` is stale.

## Verifying a change

Verify on the production build, from `website/` or with `pnpm --filter @automovie/website <script>`, because the dev server compiles the packages for minutes and serves what the export does not.

1. Run `typecheck`.
2. Run `build` for pre-export checks and bake, then the bundle check.
3. Run `smoke`, which opens every case in a headless browser.
4. Use `shots --full --scroll` at 1440 and 390 px.
   - Check both themes and reduced motion.
5. Inspect the take stills with `posters`.

Judge the screenshots under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and against the rules in DESIGN.md. Fix every finding of a round by cause before the next round.
