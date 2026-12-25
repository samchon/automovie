# src/scene/mesh/AutoMovieRenderLeaves.ts#AutoMovieRenderLeaves.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A draw path for leaves alone (`src/internal/wind-bend/prepareWindBend.ts`, `AutoMoviePhysicsWind.leaves`), while the render rules say a leaf needs no path of its own. Repair: express the turning as a declared per-part motion that the one deformation path applies.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/wind-bend/prepareWindBend.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `createPlacedDeformation.ts`, `createWindBendDeformation.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
