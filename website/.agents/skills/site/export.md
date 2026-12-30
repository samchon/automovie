# Check the static export

During verification, check the pull request's [website workflow](../../../../.github/workflows/website.yml) at the candidate SHA for site types, export, software browser smoke tests and unit tests. Never count the shared type check or root `pnpm test:unit` as site coverage. Follow the [CI rules](../../../../.agents/skills/development/testing/running.md#ci). Treat manual dispatch as publication. Never dispatch the workflow for verification.

## Local inspection

For authorized visual checks, use an existing `website/out/` export whose inputs match the revision under review. Leave builds to CI. Never infer local availability from a runner build. If a matching export is unavailable, report local inspection as unverified.

From `website/`, serve the matching export with `pnpm run serve`. Run [`pnpm run shots --reduced`](../../../scripts/shots.ts) with a `name=url` pair for each changed page. Give each capture a distinct name to avoid overwriting it.

Run once with `--width 1440` and once with `--width 390` for the default light theme. Repeat both runs with `--dark`.

Limit claims from reduced-motion stills to visible states. During authorized visual verification, bring every changed region into view. Inspect affected interactions, including hover and keyboard focus, and affected motion with reduced motion off. Report unseen regions and unobserved states as unverified.

Judge the pictures under [visual debugging](../../../../.agents/skills/visual-debugging/SKILL.md) and [Design](../../../DESIGN.md).
