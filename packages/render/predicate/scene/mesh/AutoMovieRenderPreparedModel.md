# src/scene/mesh/AutoMovieRenderPreparedModel.ts#AutoMovieRenderPreparedModel.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderPreparedModel.ts` and the 425 internal modules reachable from `prepareSceneModel` for subject words. Words found: eye, foot, leaf, leaves, rider, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bullet, DirectXTex, FCL, Filament, Godot and 5 more. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/scene-assembly/prepareSceneModel.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `anchorLayerVertices.ts`, `bindOverlayToCarrier.ts`, `createPlacedDeformation.ts`, `createWindBendDeformation.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
