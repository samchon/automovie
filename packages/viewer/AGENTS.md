# Viewer

`@automovie/viewer` owns AutoMovie's interactive inspection surface: inspector controls, the imperative canvas mount, transport state and Web Audio scheduling over compiler playback plans. Take film time, cue placement and scene evaluation from the compiler SDK, imported only from `@automovie/compiler`. When the compiler lacks something, add it there in general form or report it to its owner. Never make a substitute, a copy or a workaround here, not even for a time. Views, passes and selections belong to `@automovie/render` so the viewer and capture draw the same scene.

| Task | Skill |
| --- | --- |
| Change the transport, the inspector playhead, the canvas mount clock, audio playback or release | [Playback](.agents/skills/playback/SKILL.md) |

## Code

Mount the same subject record and request in the inspector as in capture.

Edit numerical face and body parameters only. General 3D editing is out of scope, and a section plane is only an inspection control.

Route `AutoMovieViewer.release` and a mount handle's `stop()` through the same release steps.

Keep `three`, React and React DOM as peers, so a production holds one copy of each. Import no `node:` module in shipped source.

## Verify

Unit suites run in Node with recording doubles and cover no React panel, WebGL drawing or audible sound, and no CI workflow opens the inspector. Inspect a changed panel or inspector drawing under [visual debugging](../../.agents/skills/visual-debugging/SKILL.md) in an inspector page that a production or a workspace package's `inspect` script serves. Report a change you did not inspect there as unverified.
