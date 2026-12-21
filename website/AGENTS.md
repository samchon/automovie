# Website

`@automovie/website` is the public Next.js site exported to static files. It shows the packages and owns none of their behavior. Shared scenes, archetype metadata, playground compositions and scene checks belong to `@automovie/gallery`, and a take failure, wrong motion or missing archetype belongs to its product package. [DESIGN.md](DESIGN.md) owns the layouts and visual rules.

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation. Show motions, archetypes and scene studies as typed actions composing into a take.

State only what the repository does. Take each command, file path, option, diagnostic and number from the source or a run. Show real output, or mark an excerpt as abridged and say whose numbers it shows. Leave out what a release does not ship, and show people only as the polygon man.

Link to a rule a package owns, in its JSDoc or `/api/` entry, instead of restating it. Write every page, label and doc under [documentation](../.agents/skills/prompting/documentation.md); a landing page may use short headlines, but each sentence still makes one plain claim.

## Pages

Show a card or a player from a baked take. Read `BakedManifest` at export. Load the gallery computation on demand only for an unbaked take, such as another take or a playground composition.

A scene that plays must bake. The bake exits 1 and leaves `public/baked/` unchanged when a package refuses a scene's first take or the take fails its scene check. Fix the package at fault, never the scene's grip, approach, objects, bodies or timing. Only a command filed in `MISSING_COMMANDS` lets a scene wait with `refusedUntil`, as [scene records](../gallery/.agents/skills/scenes/records.md) define.

The guide in `src/content/docs/` tells the filmmaker what to do, what happens and why. The site keeps no API reference: a page links the packages' APIs and formats to their `/api/` entries.

| Change | Place |
| --- | --- |
| A guide page | `src/content/docs/`, listed in its folder's `_meta.ts` |
| A scene study | `../gallery/src/scenes/data/`, listed in `../gallery/src/scenes/SCENES.ts` |
| An archetype producer | Its ID in `../gallery/src/archetypes/ArchetypeRegistry.ts` |
| Pre-export checks and baking | `build/` |

Import packages by their roots or by the `@automovie/gallery/compute`, `@automovie/gallery/checks` and `@automovie/recovery/photo` entries. `build/imports.ts` refuses every other subpath and any relative import into `packages/`. Refresh the gallery's [generated archetype exports](../gallery/AGENTS.md#catalogs-and-checks) after a change to the archetypes export map; `check` fails while they are stale.

## Skills

| Task | Skill |
| --- | --- |
| Run package computation on a visitor's data or measure it | [Browser work](.agents/skills/browser-work/SKILL.md) |

## Verify

The root unit run excludes `website/`. Run affected units under the [local run rules](../.agents/skills/development/testing/running.md#local-runs) and follow the [website type-check instructions](../.agents/skills/development/testing/SKILL.md#type-checking).

Check the pull request's [website workflow](../.github/workflows/website.yml) for preflight, gallery bake, export, bundle checks, browser smoke tests, scene checks and the full site unit suite.

To inspect a changed page locally, run `pnpm run build` and then `pnpm run serve` in `website/`. Use the page URL under the address the server prints. Stop the server when finished.

In a second PowerShell session in `website/`, run `pnpm run shots --full --scroll --width 1440 name=url`. Repeat at 390 px, in both themes and with reduced motion. Use `--dark` and `--reduced` for those variants. Give each capture a distinct name. Inspect the relevant baked stills with `pnpm run posters --kind scenes <id>` or `--kind motions`. Judge them under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and [DESIGN.md](DESIGN.md).

## Motion profiles

From the repository root, run `node --experimental-strip-types website/build/profile.mts --case scene:mop-the-floor:1` for one case. `--list` prints the case IDs and `--help` the other options.

Compare timings and read scene checks only from runs without `--work`. The flag adds observer cost to the timings and skips the check. A completed gallery take reports a `digest` of its baked bytes. Before comparing its timings across versions, confirm that the digests match. Build the two versions under [judging on HEAD](../.agents/skills/development/testing/running.md#judging-on-head) and run them under [measurement](../.agents/skills/optimization/measurement.md#judge-the-change). Compare runs under [scene profile cases](../gallery/.agents/skills/checks/SKILL.md#scenes-as-profile-cases).

Read `status` and `check` separately. `status` leaves out the check verdict, so a `measured` take can still fail its check. An `unread` verdict means that no check reads the take, so its motion is unverified.
