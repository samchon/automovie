# src/scene/material/AutoMovieRenderSubsurfaceShading.ts#AutoMovieRenderSubsurfaceShading.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderSubsurfaceShading.ts` and the 17 internal modules reachable from `applySubsurfaceShading` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/subsurface-scattering/applySubsurfaceShading.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `applySubsurfaceShading` is tested directly (`internal/subsurface-scattering/applySubsurfaceShading.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSubsurfaceShading.apply` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/material/AutoMovieRenderSubsurfaceShading.ts#AutoMovieRenderSubsurfaceShading.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderSubsurfaceShading.ts` and the 22 internal modules reachable from `drawWithSubsurface` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (22 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/subsurface-scattering/drawWithSubsurface.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `drawWithSubsurface` is tested directly (`internal/subsurface-scattering/drawWithSubsurface.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSubsurfaceShading.draw` through the public export on two unrelated inputs.

- satisfied: false
