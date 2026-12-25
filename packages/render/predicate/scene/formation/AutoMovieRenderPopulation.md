# src/scene/formation/AutoMovieRenderPopulation.ts#AutoMovieRenderPopulation.buildPopulation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/formation/AutoMovieRenderPopulation.ts` and the 466 internal modules reachable from `buildPopulation` for subject words. Words found: actor, eye, foot, leaf, leaves, rider, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path (`@reference` tags, 466 internal modules): Bullet, DirectXTex, FCL, Filament, Godot and 4 more. Cost and limit, as the docs of the unit and `internal/formation-instancing/buildPopulation.ts` state them: a member costs one matrix, one colour and its traits, in one batch per prototype, handedness and level of detail, and no work limit ends the build.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `ASSEMBLY_BINDINGS` (`src/internal/collision-inspection/ASSEMBLY_BINDINGS.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`) and 10 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `anchorLayerVertices.ts`, `bakeFormationClip.ts`, `bindOverlayToCarrier.ts`, `createPlacedDeformation.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false

# src/scene/formation/AutoMovieRenderPopulation.ts#AutoMovieRenderPopulation.preparePopulation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/formation/AutoMovieRenderPopulation.ts` and the 466 internal modules reachable from `buildPopulation` for subject words. Words found: actor, eye, foot, leaf, leaves, rider, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path (`@reference` tags, 466 internal modules): Bullet, DirectXTex, FCL, Filament, Godot and 4 more. Cost and limit, as the docs of the unit and `internal/formation-instancing/buildPopulation.ts` state them: a member costs one matrix, one colour and its traits, in one batch per prototype, handedness and level of detail, and no work limit ends the build.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `ASSEMBLY_BINDINGS` (`src/internal/collision-inspection/ASSEMBLY_BINDINGS.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`) and 10 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `anchorLayerVertices.ts`, `bakeFormationClip.ts`, `bindOverlayToCarrier.ts`, `createPlacedDeformation.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
