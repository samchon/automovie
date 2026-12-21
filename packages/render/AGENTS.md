# Render

`@automovie/render` projects compiler products faithfully onto pixels and GPU buffers. It draws compiler scenes, guide passes and the draw-only page, and owns inspection, capture requests and records, GPU resources and encoding instructions. The [compiler](../../.agents/skills/project/SKILL.md#compiler-ownership) supplies geometry, poses, optics, schedules and update plans. `@automovie/viewer` hosts the interactive display. `@automovie/host` serves pages and manages files and processes.

| Task | Skill |
| --- | --- |
| Draw, edit or export geometry, or share prepared buffers | [Drawn geometry](.agents/skills/geometry/SKILL.md) |
| Choose frame seconds, place poses or reduce per-frame work | [Frame placement](.agents/skills/frame-placement/SKILL.md) |
| Check a draw path, playback or the cost of a live update | [Verification](.agents/skills/verification/SKILL.md) |

## Code

Reach files, processes and pages only through injected hosts, with no React imports in `src/`. Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](docs/instrument.md) and the [request keys](docs/capture-requests.md) in step.

Request the [frame grid](.agents/skills/frame-placement/SKILL.md#choose-the-frame-grid) for the intended output. Apply the published values directly. A draw adapter must never mask a missing result with a local pose, camera or schedule.

## Verify

Test reusable behavior with in-memory hosts. Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/render test <path>` from the root. [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
