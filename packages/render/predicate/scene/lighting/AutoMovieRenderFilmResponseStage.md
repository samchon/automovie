# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.planGlare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmResponseStage.ts` and the 1 internal modules reachable from `planFilmGlareImplementation` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (1 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/film-compositing/planFilmGlareImplementation.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planFilmGlareImplementation` is tested directly (`internal/film-compositing/planFilmGlareImplementation.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmResponseStage.planGlare` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.prototype.accumulate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmResponseStage.ts` and the 174 internal modules reachable from `accumulateFilmResponseSample` for subject words. Words found: eye, foot. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Embree, Humanoit, MToon, TressFX, three-vrm and 1 more. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/film-compositing/accumulateFilmResponseSample.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `CARTOON_STAGES` (`src/internal/cartoon-drawing/CARTOON_STAGES.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `MESH_STRANDS` (`src/internal/strand-coverage/MESH_STRANDS.ts:6`) and 3 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderFilmResponseStage.prototype.accumulate` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.prototype.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmResponseStage.ts` and the 7 internal modules reachable from `disposeFilmResponseStage` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Release the stage's targets, programs and quad."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 2 test blocks, among them "carries alpha through the final pass only for a draw over a transparent clear" (`scene/lighting/AutoMovieRenderFilmResponseStage.test.ts:24`); "passes the chosen curve to the response shader at unit exposure" (`scene/assembly/filmToneCurves.test.ts:70`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.prototype.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmResponseStage.ts` and the 174 internal modules reachable from `drawFilmResponseStage` for subject words. Words found: eye, foot. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bevy, Embree, Humanoit, MToon, OpenUSD and 3 more. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/film-compositing/drawFilmResponseStage.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `CARTOON_STAGES` (`src/internal/cartoon-drawing/CARTOON_STAGES.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `MESH_STRANDS` (`src/internal/strand-coverage/MESH_STRANDS.ts:6`) and 3 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 2 test blocks, among them "carries alpha through the final pass only for a draw over a transparent clear" (`scene/lighting/AutoMovieRenderFilmResponseStage.test.ts:24`); "passes the chosen curve to the response shader at unit exposure" (`scene/assembly/filmToneCurves.test.ts:70`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.resolveBeautyComposition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmResponseStage.ts` and the 2 internal modules reachable from `resolveFilmBeautyCompositionImplementation` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/film-compositing/resolveFilmBeautyCompositionImplementation.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `resolveFilmBeautyCompositionImplementation` is tested directly (`internal/film-compositing/resolveFilmBeautyCompositionImplementation.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmResponseStage.resolveBeautyComposition` through the public export on two unrelated inputs.

- satisfied: false
