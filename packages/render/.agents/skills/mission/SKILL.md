---
name: mission
description: Defines render ownership, exclusions, drawing-vs-physical verdict boundaries, fault policy and imports.
---

# Render mission

`@automovie/render` draws compiler scenes and guide passes, and owns GPU pass planning, irradiance probe shading, morph and surface-detail drawing layout, semantic masks, the draw-only page, inspection, capture requests and records, GPU resources and encoding instructions.

## Ownership and exclusions

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/compiler`, `@automovie/kinematics`, `@automovie/geometry` | Geometry, poses, optics, schedules and compiled scene state |
| `@automovie/physics`, `@automovie/compiler` | Binary64 physical penetration, contact acceptance verdicts and collision mechanics |
| `@automovie/viewer` | Interactive inspector controls, canvas mount, transport and Web Audio |
| `@automovie/host` | Serving pages and managing files and processes |

Compute only drawing data. When the compiler lacks a calculation, such as a contact, collision check, figure build or pose, add it at its owner in general form or report it there. Never compute it here.

## Boundaries and targets

- Draw every subject on one path under [no subject knowledge](../contracts/clauses.md#ownership-and-demand), from the properties its surface declares. Hair, a leaf, water, a person or the marks of a drawn face need no path of their own. Offer the cartoon style to any subject.
- Judge physical penetration and contact acceptance in binary64 at `@automovie/physics` or `@automovie/compiler` from declared physical tolerances. Display or GPU float32 rounding and mesh-vs-solid draw excess may produce drawing observations only, never physical error verdicts or widened penetration allowances.
- Distinguish drawing-math unit tests from visual and GPU capability: report uninspected GPU passes, shadows, alpha, mipmaps and cartoon pictures as unverified until captured and seen, and migrate any remaining physical search logic to `@automovie/physics`.
- Give a look, such as wet cloth or foam, by the [simplest](../../../../../.agents/skills/optimization/work.md#method) standard shading that shows it, never by simulating its cause.
- Never add an offset, light, pass or option that rescues one picture. Correct the declared property or the step that misreads it.
- Import the executable SDK only from `@automovie/compiler`, and the public roots of implementation packages and `@automovie/exchange` only to draw their products. Every body, including the polygon man, arrives as data, so never import `@automovie/human`. Only this package and `@automovie/viewer` expose `three` publicly; a subject module outside the barrel of another package may import `three` to build what is drawn.
- Reach files, processes, compression, digests and pages only through injected hosts, with no React import and no static or dynamic `node:` lookup in `src/`.

## Inspection and faults

- Draw what cannot be drawn as stated as near as it can be, with a fault from `src/internal/draw-faults/`. Refuse only a request that cannot be understood, a missing GPU, a damaged file or a capture into another capture's folder.
- Add views, passes, marks and request keys here for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](../../../docs/instrument.md) and the [request keys](../../../docs/capture-requests.md) in step.

Apply frame placement, surface derivation, buffer sharing and operation-count proofs under [Drawing](../drawing/SKILL.md).
