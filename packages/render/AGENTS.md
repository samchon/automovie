# Render

`@automovie/render` builds and draws scenes, guide passes and the draw-only page, and owns inspection, capture plans and records, frame schedules and encoding plans. Files, processes and pages belong to the hosts that `viewer` and `cli` implement. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Reach files, processes and pages only through injected hosts, with no React imports in `src/`. Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](docs/instrument.md) and the [request keys](docs/capture-requests.md) in step.

Compute a frame's second from its index and rate. [Time](../../.agents/skills/motion/laws/time.md#forms)

## Verify

Test reusable behavior with in-memory hosts. Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/render test <path>` from the root. [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
