# Viewer

`@automovie/viewer` owns the interactive inspector: its controls, canvas mount, transport and Web Audio scheduling over compiler playback plans.

- Take film time, loop wraps, frame stepping, audio cue and loop placement and scene evaluation from `@automovie/compiler` under [mission boundaries](.agents/skills/mission/SKILL.md#boundaries-and-targets), never recomputing them locally or holding a module-level compiler instance across mounts.
- Keep views, passes, incremental drawing, scene measurements and selections in `@automovie/render`, edit numerical face and body parameters only, and add no control or correction for one scene.
- Keep `three`, React and React DOM as peers and import no `node:` module in shipped source.
- Because no test or CI job covers React panels, WebGL drawing or audible sound, inspect changed panels or drawings under [visual debugging](../../.agents/skills/visual-debugging/SKILL.md) or report them as unverified.

| Task | Skill |
| --- | --- |
| Check ownership, exclusions, peer rules or verification boundaries | [Mission](.agents/skills/mission/SKILL.md) |
| Write or change a public function or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Change transport, inspector playhead, canvas mount clock, audio playback, cleanup or clock counts | [Playback](.agents/skills/playback/SKILL.md) |
