# Render

`@automovie/render` draws compiler scenes and guide passes, and owns the draw-only page, inspection, capture requests and records, GPU resources and encoding instructions. `@automovie/viewer` hosts the interactive display, and `@automovie/host` serves pages and manages files and processes.

| Task | Skill |
| --- | --- |
| Draw, edit or export geometry, share buffers, place frames or poses, or check any of these | [Drawing](.agents/skills/drawing/SKILL.md) |

- Compute only drawing data. The compiler supplies geometry, poses, optics and schedules. When it lacks a calculation, add it there in general form or report it to its owner. Never make it here.
- Draw every subject on one path, from the properties its surface declares. Hair, a leaf, water or a person needs no path of its own.
- Draw what cannot be drawn as stated as near as it can be, and name the difference with a fault from `src/internal/draw-faults/`. Refuse only a request that cannot be understood, a missing GPU, a damaged file or a capture into another capture's folder.
- Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](docs/instrument.md) and the [request keys](docs/capture-requests.md) in step.
- Import the executable SDK only from `@automovie/compiler`, and the public roots of implementation packages and `exchange` only to draw their products. Only this package and `@automovie/viewer` expose `three` publicly. A subject module outside the barrel of another package may import it to build what is drawn.
- Reach files, processes and pages only through injected hosts, with no React or `node:` import in `src/`.
