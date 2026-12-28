---
name: site
description: Writes the public guide, displays SDK results in the browser and verifies the static export.
---

# Site pages

Lead with the screenplay, its staged performance and deterministic frame generation. Apply the [writing rules](../../../../.agents/skills/prompting/documentation.md) to every page, label and document. A landing page headline may be short but must make one plain claim.

- State only what the repository does and a release ships. Verify each command, path, option, diagnostic and number against the source or a run.
- Show real output. Label abridged excerpts and say whose numbers they show.
- Use the polygon man for people except on the [People page](../../../DESIGN.md#people). Load its prebuilt figures.
- Tell the filmmaker what to do, what happens and why. Link to the owning package's rule, API or format instead of restating it.

## Browser behavior

Take archetypes and metadata from `@automovie/archetypes`. Compile them in the browser with `@automovie/compiler` and show the findings beside the picture. Report a wrong form, missing archetype or false measurement to its owner. Never compensate with a local calculation or a changed input.

- Load a package with `import()` when its card nears the viewport or the reader opens it. Load only packages allowed by the [bundle check](../../../scripts/bundles.ts) on first load. Never widen that list to pass.
- Keep visitor files in the browser. Allow only the same-origin GET requests needed for scripts and model data.
- Reuse the worker and its SDK session across reads. Close both when the page clears its inputs.

## Verify

Use the pull request's [website workflow](../../../../.github/workflows/website.yml) for types, build and unit tests. The shared [type check](../../../../.agents/skills/development/testing/running.md#type-checking) and root `pnpm test:unit` exclude the site. Never start a separate local `tsc` or `ttsc` check.

For local visual inspection, build and serve the export. Capture the changed page with `pnpm run shots` at 1440 and 390 px in both themes with reduced motion. Judge the pictures under [visual debugging](../../../../.agents/skills/visual-debugging/SKILL.md) and [Design](../../../DESIGN.md).

[Measure](../../../../.agents/skills/optimization/measurement.md#find-the-cause) browser work on the exported site with its real worker and backend.
