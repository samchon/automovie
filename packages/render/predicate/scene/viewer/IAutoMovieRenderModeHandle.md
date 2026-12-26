# src/scene/viewer/IAutoMovieRenderModeHandle.ts#IAutoMovieRenderModeHandle.restore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderModeHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. The handle comes from `AutoMovieRenderSceneRenderMode.apply`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The public pose and factory cases of `scene/viewer/AutoMovieRenderSceneRenderMode.test.ts` restore handles twice. They count one geometry release per bone segment and exactly one disposal per replacement material, then compare the scene children and the original material references.

- satisfied: true

# src/scene/viewer/IAutoMovieRenderModeHandle.ts#IAutoMovieRenderModeHandle.update

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderModeHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/viewer/IAutoMovieRenderModeHandle.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. The handle comes from `AutoMovieRenderSceneRenderMode.apply`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

“Updates every visible bone segment” in `scene/viewer/AutoMovieRenderSceneRenderMode.test.ts` moves the same root across five samples, including backward and repeated seeks. For three different branch layouts it reads all six coordinates of every line after the public handle's `update` and checks them against the translated endpoints.

- satisfied: true
