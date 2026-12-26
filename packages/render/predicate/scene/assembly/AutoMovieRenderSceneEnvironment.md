# src/scene/assembly/AutoMovieRenderSceneEnvironment.ts#AutoMovieRenderSceneEnvironment.applySceneEnvironment

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneEnvironment.ts` and the 8 internal modules reachable from `applySceneEnvironment` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (8 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/environment-lighting/applySceneEnvironment.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `applySceneEnvironment` is tested directly (`internal/environment-lighting/applySceneEnvironment.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSceneEnvironment.applySceneEnvironment` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderSceneEnvironment.ts#AutoMovieRenderSceneEnvironment.applySceneFog

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneEnvironment.ts` and the 2 internal modules reachable from `applySceneFog` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/environment-lighting/applySceneFog.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `applySceneFog` is tested directly (`internal/environment-lighting/applySceneFog.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSceneEnvironment.applySceneFog` through the public export on two unrelated inputs.

- satisfied: false
