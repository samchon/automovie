# src/scene/assembly/AutoMovieRenderEffect.ts#AutoMovieRenderEffect.buildInstancedEffect

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderEffect.ts` and the 61 internal modules reachable from `buildInstancedEffect` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Filament, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/formation-instancing/buildInstancedEffect.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `buildInstancedEffect` is tested directly (`internal/formation-instancing/buildInstancedEffect.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderEffect.buildInstancedEffect` through the public export on two unrelated inputs.

- satisfied: false
