# src/scene/geometry/AutoMovieRenderSceneSpace.ts#AutoMovieRenderSceneSpace.buildObject

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/geometry/AutoMovieRenderSceneSpace.ts` and the 6 internal modules reachable from `buildSceneSpace` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (6 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/scene-assembly/buildSceneSpace.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `buildSceneSpace` is tested directly (`internal/scene-assembly/buildSceneSpace.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSceneSpace.buildObject` through the public export on two unrelated inputs.

- satisfied: false
