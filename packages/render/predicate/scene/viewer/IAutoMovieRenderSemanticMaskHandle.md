# src/scene/viewer/IAutoMovieRenderSemanticMaskHandle.ts#IAutoMovieRenderSemanticMaskHandle.restore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderSemanticMaskHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. The handle comes from `AutoMovieRenderSemanticMask.apply`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The reordered-build case in `scene/viewer/AutoMovieRenderSemanticMask.test.ts` restores the public handle twice for both sphere and box scenes. Each run observes three material releases and recovers the borrowed fog and original material references. A later application with a different prop binding restores the same original prop material.

- satisfied: true
