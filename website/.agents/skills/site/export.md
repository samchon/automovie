# Check the static export

During verification, check the pull request's [website workflow](../../../../.github/workflows/website.yml) at the candidate SHA for site types, export, software browser smoke tests and unit tests. Never count the shared type check or root `pnpm test:unit` as site coverage. Follow the [CI rules](../../../../.agents/skills/development/testing/running.md#ci) and [type checking](../../../../.agents/skills/development/testing/running.md#type-checking).

## Local inspection

For authorized visual checks, use an existing `website/out/` export whose inputs match the revision under review. Leave builds to CI. Never infer local availability from a runner build. If a matching export is unavailable, report local inspection as unverified.

From `website/`, serve the matching export with `pnpm run serve`. Run [`pnpm run shots --reduced`](../../../scripts/shots.ts) with a distinct `name=url` per changed page at `--width 1440` and `--width 390`, both in the default light theme and with `--dark`.

Limit claims from reduced-motion stills to visible states. During authorized visual verification, bring every changed region into view. Inspect affected interactions, including hover and keyboard focus. Inspect affected motion with reduced motion off. Report unseen regions and unobserved states as unverified.

Judge the pictures under [visual debugging](../../../../.agents/skills/visual-debugging/SKILL.md) and [Design](../../../DESIGN.md).

For animated examples, inspect approach, arrival, hold and departure at speed and frame by frame. Seek directly to the middle of a hold and back across release. Check that the same pose appears at the same time and that the attached point follows its moving reference without sliding.
