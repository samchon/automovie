# Render

`@automovie/render` draws compiler scenes and guide passes, and owns GPU pass planning, irradiance probe shading, morph and surface-detail drawing layout, semantic masks, the draw-only page, inspection, capture requests and records, GPU resources and encoding instructions. `@automovie/viewer` hosts the interactive display, and `@automovie/host` serves pages and manages files and processes.

| Task | Skill |
| --- | --- |
| Write or change a public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Draw, edit or export geometry, share buffers, place frames or poses, or check any of these | [Drawing](.agents/skills/drawing/SKILL.md) |

Compute only drawing data. The compiler supplies geometry, poses, optics, contacts, collision verdicts and schedules. When it lacks a calculation, such as a contact, collision check, figure build or pose, add it there in general form or report it to its owner. Never make it here.

- Draw every subject on one path, from the properties its surface declares. Hair, a leaf, water, a person or the marks of a drawn face need no path of their own. Offer the cartoon style to any subject.
- Judge physical penetration and contact acceptance in binary64 at `@automovie/physics` or `@automovie/compiler` from declared physical tolerances. Display or GPU float32 rounding and mesh-vs-solid draw excess may produce drawing observations only, never physical error verdicts or widened penetration allowances.
- Give a look, such as wet cloth or foam, by the [simplest](../../.agents/skills/optimization/work.md#method) standard shading that shows it, never by simulating its cause.
- Never add an offset, light, pass or option that rescues one picture. Correct the property that is declared wrongly or the step that misreads it.
- Draw what cannot be drawn as stated as near as it can be, with a fault from `src/internal/draw-faults/`. Refuse only a request that cannot be understood, a missing GPU, a damaged file or a capture into another capture's folder.
- Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](docs/instrument.md) and the [request keys](docs/capture-requests.md) in step.
- Import the executable SDK only from `@automovie/compiler`, and the public roots of implementation packages and `exchange` only to draw their products. A body, the polygon man included, arrives as data, so never import `@automovie/human`. Only this package and `@automovie/viewer` expose `three` publicly. A subject module outside the barrel of another package may import it to build what is drawn.
- Reach files, processes, compression, digests and pages only through injected hosts, with no React import and no static or dynamic `node:` lookup in `src/`.
