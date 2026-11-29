# Render package

`@automovie/render` owns scene building, drawing, guide passes, inspection, capture plans and records, frame schedules and encoding plans, and the draw-only page. It plans and draws but launches nothing. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Evaluating a scene or motion at a time | `engine`, `motions` |
| Browser, FFmpeg and file hosts | `cli` |
| The interactive display and React controls | `viewer` |
| Contracts of requests, records and hosts it exposes | `interface` |

Files, processes and pages reach this package only through injected hosts. Test reusable behavior with an in-memory host.

## Adding a view, pass, mark or request key

Add it here so the inspector in `viewer` and the capture host in `cli` both gain it, as [visual debugging](../../.agents/skills/visual-debugging/SKILL.md) requires. `AutoMovieRenderInspectionRequest.parseRequest` reads the shared URL and CLI request; keep it, [the instrument](docs/instrument.md) and [the request keys](docs/capture-requests.md) in step.

## Invariants

- Nothing under `src/` imports `node:` or React.
- Only `render` and `viewer` expose `three` in their public surface.
- Hosts are injected; this package never spawns a process or opens a file.

## Checks

Tests are named `test_render_<case>` under `test/src/features/render/`, with capture planning under `test/src/features/capture/`; select them by substring under [validation](../../.agents/skills/development/validation.md). Verify a drawing or capture change with stills under [visual debugging](../../.agents/skills/visual-debugging/SKILL.md), not by tests alone.
