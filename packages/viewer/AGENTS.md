# Viewer

`@automovie/viewer` owns AutoMovie's interactive inspection surface: inspector controls, the imperative canvas mount, transport state and Web Audio scheduling over compiler playback plans. Use the [compiler SDK](../../.agents/skills/project/SKILL.md#compiler-ownership) for film time, cue placement and scene evaluation. Views, passes and selections belong to `@automovie/render` so the viewer and capture draw the same scene.

| Task | Skill |
| --- | --- |
| Change the transport, the inspector playhead, the canvas mount clock, audio playback or release | [Playback](.agents/skills/playback/SKILL.md) |

## Code

Mount the same subject record and request in the inspector as in capture.

Edit numerical face and body parameters only. General 3D editing is out of scope, and a section plane is only an inspection control.

Route `AutoMovieViewer.release` and a mount handle's `stop()` through the same release steps.

Keep `three`, React and React DOM as peers, so a production holds one copy of each.

## Verify

Test the inspector's scene mount with the recording host, subject and report in `src/internal/test/viewer/`.

Unit suites run in Node with recording doubles and cover no React panel, WebGL drawing or audible sound. The website smoke test draws through the canvas mount, and no CI workflow opens the inspector. Inspect a changed panel or inspector drawing under [visual debugging](../../.agents/skills/visual-debugging/SKILL.md) in an inspector page that a production or a workspace package's `inspect` script serves. Report a change you did not inspect there as unverified.
