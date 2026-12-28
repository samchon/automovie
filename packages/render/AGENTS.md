# Render

`@automovie/render` draws compiler scenes and guide passes, and owns GPU pass planning, irradiance probe shading, morph and surface-detail drawing layout, semantic masks, the draw-only page, inspection, capture requests and records, GPU resources and encoding instructions.

- Compute only drawing data on one surface-driven path for [every subject](.agents/skills/contracts/clauses.md#ownership-and-demand), including cartoon style, taking geometry, poses, optics, contacts, collision verdicts and schedules from `@automovie/compiler`.
- Judge physical penetration and contact acceptance only in binary64 at `@automovie/physics` or `@automovie/compiler`; display or GPU float32 rounding and mesh-vs-solid draw excess yield drawing observations only under [mission boundaries](.agents/skills/mission/SKILL.md#boundaries-and-targets).
- Draw the nearest feasible picture with a fault from `src/internal/draw-faults/`, keep request parsing and capture docs in step under [Mission](.agents/skills/mission/SKILL.md#inspection-and-faults), and own GPU resource release on success and failure.
- Import the SDK only from `@automovie/compiler`, draw products from public roots without `@automovie/human`, expose `three` only here and in `@automovie/viewer`, and reach files, processes or pages only through injected hosts with no React or `node:` lookup in `src/`.

| Task | Skill |
| --- | --- |
| Check ownership, exclusions, physical-vs-drawing verdicts, fault policy or imports | [Mission](.agents/skills/mission/SKILL.md) |
| Write or change a public function or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Draw, edit or export geometry, share buffers, place frames or poses, or verify drawing and counts | [Drawing](.agents/skills/drawing/SKILL.md) |
