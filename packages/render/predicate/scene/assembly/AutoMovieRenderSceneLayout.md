# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.IBuildSceneProps.getModelObject

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` for subject words. Words found: eye, foot, leaf, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`scene/assembly/AutoMovieRenderSceneLayout.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSceneLayout.IBuildSceneProps.getModelObject` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.IConstructionDisplay.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` for subject words. Words found: eye, foot, leaf, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Release the owned material and geometries; idempotent, and it attempts every resource."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSceneLayout.IConstructionDisplay.dispose` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.buildConstruction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 10 internal modules reachable from `buildSceneConstruction` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Packs caller-supplied polyline coordinates into `THREE.Line` / `THREE.LineLoop` `Float32Array` buffers by plain arithmetic (`src/internal/scene-assembly/buildSceneConstruction.ts`), with no fitted constant or geometric refitting. Both `buildSceneConstruction.ts` and `src/scene/assembly/AutoMovieRenderSceneLayout.ts` state units (model metres), valid sizes (`color` in `[0, 0xffffff]`, `maxPoints >= 1`, `>= 3` closed / `>= 2` open points), linear `O(min(N, maxPoints))` cost growth, and limit behavior (draws up to `maxPoints` and records a `"construction-point-budget"` draw fault).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. `src/internal/scene-assembly/buildSceneConstruction.ts` draws polylines up to `options.maxPoints` and reports any omitted remainder via `setDrawFault` (`"construction-point-budget"`), refusing only malformed inputs (`color`, `maxPoints < 1`, duplicate/empty `id`, too few points, non-3D coordinates). Owned material and geometries are retired once via `createResourceRetirement` and cleaned up on failure via `constructOwnedSceneResources`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public export `AutoMovieRenderSceneLayout.buildConstruction` in 2 unrelated test blocks (`internal/scene-assembly/buildSceneConstruction.test.ts`): "builds a construction's curves, members and labels as drawn lines and meshes" (closed triangle section + open guide, idempotent disposal, refusal on duplicate ids, and whole-line omission fault at `maxPoints: 4`) and "draws a multi-segment 3D frame up to maxPoints and reports truncated points as a draw fault" (multi-segment 3D ridge + base ring truncated mid-line at `maxPoints: 4` with draw-fault verification).

- satisfied: true

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.buildMaterialLibrary

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 59 internal modules reachable from `buildMaterialLibrary` for subject words. Words found: eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/scene-assembly/buildMaterialLibrary.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `buildMaterialLibrary` is tested directly (`internal/scene-assembly/buildMaterialLibrary.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSceneLayout.buildMaterialLibrary` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.buildModel

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 330 internal modules reachable from `buildSceneModel` for subject words. Words found: eye, foot, leaf, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bullet, DirectXTex, FCL, Filament, Humanoit and 3 more. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/scene-assembly/buildSceneModel.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The public doc in `src/scene/assembly/AutoMovieRenderSceneLayout.ts` says a missing attached bone or part-skin joint throws, but `src/internal/scene-assembly/mountModelTemplate.ts` draws the part and sets the fault `bone-missing`. The behaviour keeps the clause and the stated contract is wrong. Repair: state the fault in the doc.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 13 test blocks, among them "reads a part's morph region pieces as the part" (`internal/collision-inspection/drawsMorphTargets.test.ts:29`); "describes display-named parts with the identity paths a staged capture matches them by" (`internal/draw-session/describeDrawScene.test.ts:192`); "draws at rest and follows a moved joint part on the next world update" (`internal/scene-assembly/bindPartSkins.test.ts:85`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.buildScene

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 166 internal modules reachable from `buildRenderScene` for subject words. Words found: eye, foot. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: DirectXTex, Humanoit, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/scene-assembly/buildRenderScene.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSceneLayout.buildScene` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.buildSoftProps

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 89 internal modules reachable from `buildSceneSoftProps` for subject words. Words found: eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: DirectXTex, Humanoit, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/soft-surface/buildSceneSoftProps.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 2 test blocks, among them "draws a declared material whole, keeps it while it is declared and returns to the plain cloth" (`internal/soft-surface/buildSceneSoftProps.test.ts:41`); "mounts each subject once, shadow-participating, and updates it in place" (`internal/soft-surface/buildSceneSoftProps.test.ts:71`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.captureMetricFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 6 internal modules reachable from `captureMetricFrame` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (6 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/scene-assembly/captureMetricFrame.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Capture the caller's current scene through an explicit calibrated camera."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSceneLayout.captureMetricFrame` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.createClosedSphereGeometry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 2 internal modules reachable from `createRenderSphereGeometry` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/scene-assembly/createRenderSphereGeometry.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "The returned geometry is caller-owned and should be disposed when its consumers retire."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSceneLayout.createClosedSphereGeometry` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/assembly/AutoMovieRenderSceneLayout.ts#AutoMovieRenderSceneLayout.createMetricOrthographicCamera

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderSceneLayout.ts` and the 4 internal modules reachable from `createMetricOrthographicCamera` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (4 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/scene-assembly/createMetricOrthographicCamera.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 2 test blocks, among them "frames a metric orthographic view at the requested metres per pixel" (`internal/scene-assembly/createMetricOrthographicCamera.test.ts:23`); "draws a plan, a slope and a side view to scale at any centre" (`internal/scene-assembly/createMetricOrthographicCamera.test.ts:130`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true
