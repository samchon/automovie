# Check the static export

Use the pull request's [website workflow](../../../../.github/workflows/website.yml) for type checks, the build and unit tests. The [shared type check](../../../../.agents/skills/development/testing/running.md#type-checking) and the root `pnpm test:unit` command exclude the site.

For local inspection, run `pnpm run serve` from `website/` to serve the revision's static export.

From `website/`, run [`pnpm run shots --reduced`](../../../scripts/shots.ts) with a `name=url` pair for each changed page. Give each capture a distinct name to avoid overwriting it.

Run once with `--width 1440` and once with `--width 390` for the default light theme. Repeat both runs with `--dark`.

Judge the pictures under [visual debugging](../../../../.agents/skills/visual-debugging/SKILL.md) and [Design](../../../DESIGN.md).
