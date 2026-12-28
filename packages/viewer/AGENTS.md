# Viewer

`@automovie/viewer` owns the interactive inspector: its controls, the canvas mount, the transport and Web Audio scheduling over compiler playback plans. Views, passes, incremental film drawing, diagnostic episode reduction, scene measurements and selections belong to `@automovie/render`, so that the viewer and capture draw and report the same scene.

| Task | Skill |
| --- | --- |
| Write or change a public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Change the transport, the inspector playhead, the canvas mount clock, audio playback or release | [Playback](.agents/skills/playback/SKILL.md) |

Take film time, loop wraps, frame stepping, audio cue and loop placement, and scene evaluation from the compiler SDK, imported only from `@automovie/compiler`. When it lacks a calculation, such as the time of a cue or a loop wrap, add it there in general form or report it to its owner. Never make it here, and keep no module-level compiler instance across mounts.

- Never add a control or a correction for one scene. When a scene plays wrongly here and in a capture alike, its declaration, the compiler or render is at fault. When only the viewer plays it wrongly, correct its clock or placement for every scene.
- Edit numerical face and body parameters only. General 3D editing is out of scope.
- Keep `three`, React and React DOM as peers, so that a production holds one copy of each. Import no `node:` module in shipped source.

No test or CI job covers a React panel, WebGL drawing or audible sound. Inspect a changed panel or drawing under [visual debugging](../../.agents/skills/visual-debugging/SKILL.md) in an inspector page that a production or a package's `inspect` script serves, or report it as unverified.
