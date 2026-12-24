# Website

`@automovie/website` is the public Next.js site exported to static files. It shows the packages and owns none of their behavior. Shared scenes, archetype metadata, playground compositions and scene checks belong to `@automovie/gallery`, and a take failure, wrong motion or missing archetype belongs to the package that owns it. [DESIGN.md](DESIGN.md) owns the layouts and visual rules.

| Task | Skill |
| --- | --- |
| Run package computation on a visitor's data or measure it | [Browser work](.agents/skills/browser-work/SKILL.md) |

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation. Show motions, archetypes and scene studies as typed actions composing into a take.

State only what the repository does. Take each command, file path, option, diagnostic and number from the source or a run. Show real output, or mark an excerpt as abridged and say whose numbers it shows. Leave out what a release does not ship. Show people only as the polygon man.

Write every page, label and doc under [documentation](../.agents/skills/prompting/documentation.md). A landing page may use short headlines, and each sentence still makes one plain claim. Link to a rule, API or format a package owns, in its JSDoc or generated `/api/` entry, instead of restating it in the guide.

## Pages

Show a card or a player from a baked take. Read `BakedManifest` at export. Load the gallery computation on demand only for an unbaked take, such as another take or a playground composition.

The bake writes every take that can be drawn and prints what is wrong with it. A page shows such a take with its findings beside it. `pnpm run scenes` fails when a scene's first take has an error or fails its scene check. Resolve the failure under [scene records](../gallery/.agents/skills/scenes/records.md). The bake itself exits 1 only for a failed process or still.

The guide in `src/content/docs/` tells the filmmaker what to do, what happens and why.

| Change | Place |
| --- | --- |
| A guide page | `src/content/docs/`, listed in its folder's `_meta.ts` |
| A scene study or an archetype producer | The [gallery catalogs](../gallery/AGENTS.md#catalogs-and-checks) |
| Pre-export checks and baking | The programs in `scripts/`, what they import in `src/` |

## Imports

Import packages by the names their manifests publish. A program in `scripts/` calls `@automovie/config` by its function's entry. `scripts/imports.ts` refuses every other subpath and any relative import into `packages/`.

A component of the browser takes values from `@automovie/gallery/page` and loads every other package with `import()` when the reader asks for it. `scripts/bundles.ts` refuses an export whose first load of a page carries any other package.

`check` fails while the gallery's [generated archetype exports](../gallery/AGENTS.md#catalogs-and-checks) are stale.

## Verify

The root `pnpm test:unit` and the [test ttsc watch](../.agents/skills/development/testing/SKILL.md#type-checking) exclude `website/`. Run affected unit tests under the [local run rules](../.agents/skills/development/testing/running.md#local-runs). Check types locally with `pnpm --filter @automovie/website typecheck`.

Verify the change in the pull request's [website workflow](../.github/workflows/website.yml) under [CI](../.agents/skills/development/testing/running.md#ci).

To inspect a changed page locally, run `pnpm run build` and then `pnpm run serve` in `website/`. Stop the server when finished.

In a second PowerShell session in `website/`, run `pnpm run shots --full --scroll --width 1440 name=url`. Repeat at 390 px, in both themes and with reduced motion. Use `--dark` and `--reduced` for those variants. Give each capture a distinct name. Inspect the relevant baked stills with `pnpm run posters --kind scenes <id>` or `--kind motions`. Judge them under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and [DESIGN.md](DESIGN.md).

## Motion profiles

From the repository root, run `node --experimental-strip-types website/scripts/profile.mts --case scene:mop-the-floor:1` for one case. `--list` prints the case IDs and `--help` the other options.

Compare timings only from runs without `--work`, which add observer cost and report no check. A completed gallery take reports the `digest` of its baked bytes, the output digest that [measurement](../.agents/skills/optimization/measurement.md#judge-the-change) compares. Build the two versions under [judging on HEAD](../.agents/skills/development/testing/running.md#judging-on-head). Compare runs under [scene profile cases](../gallery/.agents/skills/checks/SKILL.md#scenes-as-profile-cases).

Read `status` and `check` separately. `status` leaves out the check verdict, so a `measured` take can still fail its check.
