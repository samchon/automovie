# src/scene/lighting/AutoMovieRenderFilmIndirectStage.ts#AutoMovieRenderFilmIndirectStage.prototype.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmIndirectStage.ts` and the 2 internal modules reachable from `disposeFilmIndirectStage` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Release targets, probe bake, cached normal materials, programs and quad."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `disposeFilmIndirectStage` is tested directly (`internal/film-compositing/occludeFilmIndirectStage.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmIndirectStage.prototype.dispose` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/lighting/AutoMovieRenderFilmIndirectStage.ts#AutoMovieRenderFilmIndirectStage.prototype.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmIndirectStage.ts` and the 75 internal modules reachable from `drawFilmIndirectStage` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bevy, OpenUSD, XeGTAO, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/film-compositing/drawFilmIndirectStage.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `drawFilmIndirectStage` is tested directly (`internal/film-compositing/occludeFilmIndirectStage.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmIndirectStage.prototype.draw` through the public export on two unrelated inputs.

- satisfied: false
