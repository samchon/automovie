# Viewer

`@automovie/viewer` owns AutoMovie's interactive inspection surface: inspector controls, the imperative canvas mount, transport state and Web Audio scheduling over compiler playback plans. Use the [compiler SDK](../../.agents/skills/project/SKILL.md#compiler-ownership) for film time, cue placement and scene evaluation. Views, passes and selections belong to `@automovie/render` so the viewer and capture draw the same scene.

| Task | Skill |
| --- | --- |
| Change the transport, the inspector playhead, the display clock, audio playback or release | [Playback](.agents/skills/playback/SKILL.md) |

## Code

Mount the same subject record and request in the inspector as in capture, and add a missing view, pass or selection in `render` first. Keep the cleanup of `AutoMovieViewer.release` and a mount handle's `stop()` identical.

Use the public reader supplied with the subject. Keep the same `three` version as `render` and keep React and React DOM as peers.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/viewer test <path>` from the root. Test the inspector's scene mount with the recording host, subject and report in `src/internal/test/viewer/`.

Unit suites run in Node with recording doubles and cover no React panel, WebGL drawing or audible sound. The website smoke test draws through the canvas mount, and no CI workflow opens the inspector. Inspect a changed panel or inspector drawing in a production's inspector page, or report it as unverified.

[Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
