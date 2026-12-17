# Viewer

`@automovie/viewer` owns the interactive inspector, the imperative canvas mount, transport and audio playback. Views, passes and selections belong to `render`, so the viewer and capture draw the same. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Mount the same subject record and request in the inspector as in capture, and add a missing view, pass or selection in `render` first. Keep the cleanup of `AutoMovieViewer.release` and a mount handle's `stop()` identical.

Depend at runtime only on `interface`, `render` and `three`, with the same `three` version as `render`. Keep React and React DOM as peers.

## Skills

| Task | Skill |
| --- | --- |
| Change the transport, the inspector playhead, the display clock, audio playback or release | [Playback](.agents/skills/playback/SKILL.md) |

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/viewer test <path>` from the root. Test the inspector's scene mount with the recording host, subject and report in `src/internal/test/viewer/`.

Unit suites run in Node with recording doubles and cover no React panel, WebGL drawing or audible sound. The website smoke test draws through the canvas mount, and no CI workflow opens the inspector. Inspect a changed panel or inspector drawing in a production's inspector page, or report it as unverified.

[Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
