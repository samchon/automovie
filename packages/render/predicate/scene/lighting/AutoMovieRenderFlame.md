# src/scene/lighting/AutoMovieRenderFlame.ts#AutoMovieRenderFlame.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFlame.ts` and the 22 internal modules reachable from `prepareFlameRendering` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/surface-shaders/prepareFlameRendering.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "uses resolved visibility, mesh and emission without replacing buffers" (`internal/surface-shaders/prepareFlameRendering.test.ts:78`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false
