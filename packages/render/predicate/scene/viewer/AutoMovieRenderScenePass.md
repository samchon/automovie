# src/scene/viewer/AutoMovieRenderScenePass.ts#AutoMovieRenderScenePass.release

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/AutoMovieRenderScenePass.ts` and the 8 internal modules reachable from `SCENE_PASS_STAGES`, `disposeFilmResponseStage` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `SCENE_PASS_STAGES` (`src/internal/film-compositing/SCENE_PASS_STAGES.ts:8`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `disposeFilmResponseStage` is tested directly (`internal/film-compositing/drawFilmResponseStage.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderScenePass.release` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/viewer/AutoMovieRenderScenePass.ts#AutoMovieRenderScenePass.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/AutoMovieRenderScenePass.ts` and the 383 internal modules reachable from `renderScenePass` for subject words. Words found: character, eye, foot. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bevy, Embree, Humanoit, MToon, OpenUSD and 3 more. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/film-compositing/renderScenePass.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `CARTOON_STAGES` (`src/internal/cartoon-drawing/CARTOON_STAGES.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`) and 7 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
