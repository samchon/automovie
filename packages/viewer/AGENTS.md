# Viewer

`@automovie/viewer` owns the interactive inspector, the imperative canvas mount, transport and audio playback. Views, passes and selections belong to `render`, so the viewer and capture draw the same. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Mount the same subject record and request as capture, and add a missing view, pass or selection in `render` first. Keep the cleanup of `AutoMovieViewer.release` and a mount handle's `stop()` identical.

Depend at runtime only on `interface`, `render` and `three`, with the same `three` version as `render`. Keep React and React DOM as peers.

## Skills

| Task | Skill |
| --- | --- |
| Change the transport, the display clock, audio playback or release | [Playback](.agents/skills/playback/SKILL.md) |

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/viewer test <path>` from the root. [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
