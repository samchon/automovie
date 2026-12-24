# Website

`@automovie/website` is the public Next.js site exported to static files. It shows the packages and owns none of their behavior. Shared scenes, archetype metadata, playground compositions and the verdicts of takes belong to `@automovie/gallery`. [DESIGN.md](DESIGN.md) owns the layouts and visual rules.

Send a failed take, wrong motion or missing archetype to the package that owns it. Never correct it here with a calculation, a changed input or a scene of the site's own.

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation.

- State only what the repository does and a release ships. Take each command, path, option, diagnostic and number from the source or a run.
- Show real output, or mark an excerpt as abridged and say whose numbers it shows.
- Show people only as the polygon man.
- Write every page, label and doc under [documentation](../.agents/skills/prompting/documentation.md). A landing page may use short headlines, each still one plain claim.
- Tell the filmmaker in the guide what to do, what happens and why. Link to a rule, API or format a package owns instead of restating it.

## Pages

Show a card or a player from a baked take, with its findings beside it. Load the gallery computation on demand only for an unbaked take, such as a playground composition.

- A browser component takes values from `@automovie/gallery/page` and loads every other package with `import()` when the reader asks for it, so that the first load carries no other package.
- A visitor's files stay in the browser. Allow only the same-origin GET requests a page needs for its scripts and model data.
- Keep a worker and its SDK session for repeated reads, and close it when the page clears its inputs.

## Verify

The root `pnpm test:unit` and the test ttsc watch exclude `website/`. Check types with `pnpm --filter @automovie/website typecheck`, and verify the change in the pull request's [website workflow](../.github/workflows/website.yml).

To inspect a changed page locally, build and serve the export and capture it with `pnpm run shots` at widths of 1440 and 390 px, in both themes and with reduced motion. Inspect the baked stills with `pnpm run posters`. Judge them under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and [DESIGN.md](DESIGN.md).

Measure browser work in the exported site with its real worker and backend, not a development server.

Profile a take with `scripts/profile.mts` and compare runs as [scene profile cases](../gallery/.agents/skills/takes/SKILL.md#scenes-as-profile-cases). Leave out `--work`, which adds observer cost and reports no check. A take that was measured can still have failed its verdict.
