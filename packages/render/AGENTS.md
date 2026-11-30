# Render

## Draw and plan

`@automovie/render` builds and draws scenes, guide passes and the draw-only page. It owns inspection, capture plans and records, frame schedules and encoding plans. Access files, processes and pages through injected hosts. Keep `node:` and React imports outside `src/`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](docs/instrument.md) and the [request keys](docs/capture-requests.md) in step.

## Verify

Test reusable behavior with in-memory hosts. Select the affected `test_render_` cases or capture planning tests in `test/src/features/capture/`. Review stills for drawing and capture changes. [Validation](../../.agents/skills/development/validation.md) · [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md).
