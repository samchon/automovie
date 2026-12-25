# src/film/AutoMovieRenderSurface.ts#AutoMovieRenderSurface.ILevelProps.layers

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/film/AutoMovieRenderSurface.ts` is typed on garment records (`IAutoMovieGarmentLayer`, `IAutoMovieGarmentHistory`). Repair: take a surface record named by what it holds, not by the kind of object it came from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`film/AutoMovieRenderSurface.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Called once, when the level is first shown."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSurface.ILevelProps.layers` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/film/AutoMovieRenderSurface.ts#AutoMovieRenderSurface.level

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/film/AutoMovieRenderSurface.ts` is typed on garment records (`IAutoMovieGarmentLayer`, `IAutoMovieGarmentHistory`). Repair: take a surface record named by what it holds, not by the kind of object it came from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/soft-surface/captureSurfaceLayers.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "opens the records of a level on demand and tells what the picture lacks" (`film/AutoMovieRenderSurface.test.ts:6`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/film/AutoMovieRenderSurface.ts#AutoMovieRenderSurface.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/film/AutoMovieRenderSurface.ts` is typed on garment records (`IAutoMovieGarmentLayer`, `IAutoMovieGarmentHistory`). Repair: take a surface record named by what it holds, not by the kind of object it came from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/soft-surface/prepareSurfaceReader.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 3 test blocks, among them "uploads two subjects on one clock and disposes their projections" (`internal/soft-surface/captureSurfaceLayers.test.ts:24`); "draws a surface in the whole material its finish states" (`internal/soft-surface/captureSurfaceLayers.test.ts:45`); "draws the first of two surfaces of one name and a finish within its range, and names both" (`internal/soft-surface/captureSurfaceLayers.test.ts:62`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true
