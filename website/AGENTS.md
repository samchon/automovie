# Website

`@automovie/website` is the public Next.js site exported to static files. It shows the packages and owns none of their behavior. Shared scenes, archetype metadata, playground compositions and scene checks belong to `@automovie/gallery`, and a take failure, wrong motion or missing archetype belongs to the package that owns it. Never correct one here with a calculation, copy or workaround of the site's own. [DESIGN.md](DESIGN.md) owns the layouts and visual rules.

| Task | Skill |
| --- | --- |
| Run package computation on a visitor's data or measure it | [Browser work](.agents/skills/browser-work/SKILL.md) |

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation. Show motions, archetypes and scene studies as typed actions composing into a take.

State only what the repository does. Take each command, file path, option, diagnostic and number from the source or a run. Show real output, or mark an excerpt as abridged and say whose numbers it shows. Leave out what a release does not ship. Show people only as the polygon man.

Write every page, label and doc under [documentation](../.agents/skills/prompting/documentation.md). A landing page may use short headlines, and each sentence still makes one plain claim. Link to a rule, API or format a package owns, in its JSDoc or generated `/api/` entry, instead of restating it in the guide. The guide tells the filmmaker what to do, what happens and why.

## Pages

Show a card or a player from a baked take. Load the gallery computation on demand only for an unbaked take, such as another take or a playground composition.

Show a take that has findings with its findings beside it. A scene whose first take has an error or fails its scene check fails `pnpm run scenes`. Resolve that failure under [scenes](../gallery/.agents/skills/scenes/SKILL.md#the-specification-survives-a-failure).

A component of the browser takes values from `@automovie/gallery/page` and loads every other package with `import()` when the reader asks for it, so the first load of a page carries no other package.

## Verify

The root `pnpm test:unit` and the [test ttsc watch](../.agents/skills/development/testing/SKILL.md#type-checking) exclude `website/`. Run affected unit tests under the [local run rules](../.agents/skills/development/testing/SKILL.md#local-runs) and check types locally with `pnpm --filter @automovie/website typecheck`. Verify the change in the pull request's [website workflow](../.github/workflows/website.yml) under [CI](../.agents/skills/development/testing/SKILL.md#ci).

To inspect a changed page locally, build and serve the export and capture it with `pnpm run shots` at widths of 1440 and 390 px, in both themes and with reduced motion. Inspect the relevant baked stills with `pnpm run posters`. Judge them under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and [DESIGN.md](DESIGN.md). Stop the server when finished.

## Motion profiles

Profile a take with `scripts/profile.mts`. Compare timings only from runs without `--work`, which add observer cost and report no check. The reported `digest` is the output digest that [measurement](../.agents/skills/optimization/measurement.md#judge-the-change) compares. Build the two versions under [judging on HEAD](../.agents/skills/development/testing/SKILL.md#judging-on-head) and compare them as [scene profile cases](../gallery/.agents/skills/checks/SKILL.md#scenes-as-profile-cases).

Read `status` and `check` separately. `status` leaves out the check verdict, so a `measured` take can still fail its check.
