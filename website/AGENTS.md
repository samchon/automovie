# Website

`@automovie/website` is the public Next.js site exported to static files. It shows the packages and owns none of their behavior. [DESIGN.md](DESIGN.md) owns the layouts and visual rules.

Send a wrong form, a missing archetype or a false measurement to the package that owns it. Never correct it here with a calculation or a changed input.

## What the site says

Lead with the screenplay, its staged performance and deterministic frame generation.

- State only what the repository does and a release ships. Take each command, path, option, diagnostic and number from the source or a run.
- Show real output, or mark an excerpt as abridged and say whose numbers it shows.
- Show people only as the polygon man.
- Write every page, label and doc under [documentation](../.agents/skills/prompting/documentation.md). A landing page may use short headlines, each still one plain claim.
- Tell the filmmaker in the guide what to do, what happens and why. Link to a rule, API or format a package owns instead of restating it.

## Pages

Take archetypes and their metadata from `@automovie/archetypes`, compile them in the browser with `@automovie/compiler`, and show the findings beside the picture.

- Load a package with `import()` when its card comes near the window or the reader opens it. A first load carries only the packages that [the bundle check](scripts/bundles.ts) allows. Never widen that list to pass the check.
- A visitor's files stay in the browser. Allow only the same-origin GET requests a page needs for its scripts and model data.
- Keep a worker and its SDK session for repeated reads, and close it when the page clears its inputs.

## Verify

The root `pnpm test:unit` and the shared `test/` `tsc --watch` exclude `website/`. Verify `website/` types, build and unit tests in the pull request's [website workflow](../.github/workflows/website.yml), without starting a separate local `tsc` or `ttsc` check.

To inspect a changed page locally, build and serve the export and capture it with `pnpm run shots` at widths of 1440 and 390 px, in both themes and with reduced motion. Judge the pictures under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and [DESIGN.md](DESIGN.md).

Measure browser work in the exported site with its real worker and backend, not a development server.
