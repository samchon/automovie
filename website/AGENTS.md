# Website

`@automovie/website` is the public Next.js site exported to static files. It shows the packages and owns none of their behavior. Shared scenes, archetype metadata, playground compositions and scene checks belong to `@automovie/gallery`, and a take failure, wrong motion or missing archetype belongs to the package that owns it. Never correct one here with a calculation, copy or workaround of the site's own. [DESIGN.md](DESIGN.md) owns the layouts and visual rules.

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation. Show motions, archetypes and scene studies as typed actions composing into a take.

State only what the repository does. Take each command, file path, option, diagnostic and number from the source or a run. Show real output, or mark an excerpt as abridged and say whose numbers it shows. Leave out what a release does not ship. Show people only as the polygon man.

Write every page, label and doc under [documentation](../.agents/skills/prompting/documentation.md). A landing page may use short headlines, and each sentence still makes one plain claim. Link to a rule, API or format a package owns instead of restating it in the guide. The guide tells the filmmaker what to do, what happens and why.

## Pages

Show a card or a player from a baked take, with its findings beside it. Load the gallery computation on demand only for an unbaked take, such as a playground composition.

A component of the browser takes values from `@automovie/gallery/page` and loads every other package with `import()` when the reader asks for it, so the first load of a page carries no other package.

A visitor's files stay in the browser. Allow only the same-origin GET requests a page needs for its scripts and model data. Keep a worker and its SDK session for repeated reads, and close it when the page clears its inputs.

## Verify

The root `pnpm test:unit` and the test ttsc watch exclude `website/`. Check types with `pnpm --filter @automovie/website typecheck`, and verify the change in the pull request's [website workflow](../.github/workflows/website.yml).

To inspect a changed page locally, build and serve the export and capture it with `pnpm run shots` at widths of 1440 and 390 px, in both themes and with reduced motion. Inspect the relevant baked stills with `pnpm run posters`. Judge them under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and [DESIGN.md](DESIGN.md).

Measure browser work in the exported site with its real worker and backend, not a development server. Report a number only for the backend that produced it.

Profile a take with `scripts/profile.mts` and compare runs as [scene profile cases](../gallery/.agents/skills/takes/SKILL.md#scenes-as-profile-cases), only without `--work`, which adds observer cost and reports no check. Its `status` leaves out the `check` verdict, so a `measured` take can still fail its check.
