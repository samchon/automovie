# Render

`@automovie/render` builds and draws scenes, guide passes and the draw-only page, and owns inspection, capture plans and records, frame schedules and encoding plans. `viewer` hosts the interactive display. `host` serves production pages and handles files and processes. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Reach files, processes and pages only through injected hosts, with no React imports in `src/`. Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](docs/instrument.md) and the [request keys](docs/capture-requests.md) in step.

Compute a frame's second from its index on the [grid its consumer uses](.agents/skills/frame-placement/SKILL.md#choose-the-frame-grid), never by accumulating intervals.

## Skills

| Task | Skill |
| --- | --- |
| Draw, edit or export geometry, or share prepared buffers | [Drawn geometry](.agents/skills/geometry/SKILL.md) |
| Choose frame seconds, place poses or reduce per-frame work | [Frame placement](.agents/skills/frame-placement/SKILL.md) |
| Check a draw path, playback or the cost of a live update | [Verification](.agents/skills/verification/SKILL.md) |

## Verify

Test reusable behavior with in-memory hosts. Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/render test <path>` from the root. [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
