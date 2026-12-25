# src/scene/skeletal/AutoMovieRenderDualQuaternionSkinning.ts#AutoMovieRenderDualQuaternionSkinning.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/skeletal/AutoMovieRenderDualQuaternionSkinning.ts` and the 20 internal modules reachable from `applyDualQuaternionSkinning` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/skeletal-pose/applyDualQuaternionSkinning.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests apply it to set up materials for other units; none asserts the deformation or the patched program it produces through the public name. Repair: assert both on two unrelated rigs.

- satisfied: false
