# Render

`@automovie/render` projects compiler products faithfully onto pixels and GPU buffers. It draws compiler scenes, guide passes and the draw-only page, and owns inspection, capture requests and records, GPU resources and encoding instructions. The [compiler](../../.agents/skills/project/SKILL.md#compiler-ownership) supplies geometry, poses, optics and schedules. Render computes only drawing data from them. `@automovie/viewer` hosts the interactive display. `@automovie/host` serves pages and manages files and processes.

| Task | Skill |
| --- | --- |
| Draw, edit or export geometry, or share prepared buffers | [Drawn geometry](.agents/skills/drawn-geometry/SKILL.md) |
| Choose frame seconds, place poses or reduce per-frame work | [Frame placement](.agents/skills/frame-placement/SKILL.md) |
| Check a draw path, playback or the cost of a live update | [Verification](.agents/skills/verification/SKILL.md) |

## Code

Reach files, processes and pages only through injected hosts, with no React imports in `src/`.

Draw what cannot be drawn as stated as near as it can be, and name the difference with a fault from `src/internal/draw-faults/`. Refuse only a request that cannot be understood, a missing GPU, a damaged file or a capture into another capture's folder.

Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](docs/instrument.md) and the [request keys](docs/capture-requests.md) in step.

## Verify

Test reusable behavior with in-memory hosts. Judge drawn output under [visual debugging](../../.agents/skills/visual-debugging/SKILL.md).
