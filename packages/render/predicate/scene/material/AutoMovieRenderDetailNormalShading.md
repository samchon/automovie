# src/scene/material/AutoMovieRenderDetailNormalShading.ts#AutoMovieRenderDetailNormalShading.IShaderPatch.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderDetailNormalShading.ts` and the 17 internal modules reachable from `applyDetailNormalShading` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/surface-shaders/applyDetailNormalShading.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderDetailNormalShading.IShaderPatch.apply` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/material/AutoMovieRenderDetailNormalShading.ts#AutoMovieRenderDetailNormalShading.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderDetailNormalShading.ts` and the 17 internal modules reachable from `applyDetailNormalShading` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/surface-shaders/applyDetailNormalShading.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderDetailNormalShading.apply` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/material/AutoMovieRenderDetailNormalShading.ts#AutoMovieRenderDetailNormalShading.createShaderPatch

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderDetailNormalShading.ts` and the 5 internal modules reachable from `createDetailNormalShaderPatch` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/surface-shaders/createDetailNormalShaderPatch.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `createDetailNormalShaderPatch` is tested directly (`internal/surface-shaders/createDetailNormalShaderPatch.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDetailNormalShading.createShaderPatch` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/material/AutoMovieRenderDetailNormalShading.ts#AutoMovieRenderDetailNormalShading.spliceTangentNormal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderDetailNormalShading.ts` and the 2 internal modules reachable from `editShader` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/shader-program/editShader.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `editShader` is tested directly (`internal/shader-program/editShader.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDetailNormalShading.spliceTangentNormal` through the public export on two unrelated inputs.

- satisfied: false
