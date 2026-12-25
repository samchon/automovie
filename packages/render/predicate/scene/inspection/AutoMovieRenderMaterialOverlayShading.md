# src/scene/inspection/AutoMovieRenderMaterialOverlayShading.ts#AutoMovieRenderMaterialOverlayShading.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/AutoMovieRenderMaterialOverlayShading.ts` and the 17 internal modules reachable from `applyMaterialOverlayShading` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/surface-shaders/applyMaterialOverlayShading.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `applyMaterialOverlayShading` is tested directly (`internal/surface-shaders/applyMaterialOverlayShading.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderMaterialOverlayShading.apply` through the public export on two unrelated inputs.

- satisfied: false
