# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.beginDrawing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`openDrawing` takes only the scene. It associates an empty collection with this output regardless of the scene's objects, materials and cameras.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`openDrawing` pushes a map onto the scene's stack in amortized constant time. `releaseSurfaceDrawing` expires the preceding standalone observation in constant time. Neither operation scans the scene or applies an optical calculation or size limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The scene owns a non-enumerable slot for open observations. The caller receives the handle that removes its observation. `submitDrawCall` and the inspector release it on success, failure and cancellation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`isolates drawing reports across nested views, concurrent scenes and cancellation` in `src/internal/cartoon-drawing/drawCartoonScene.test.ts` opens two observations on one scene and another on a separate scene. It distinguishes missing strand offsets from missing hatch coordinates and checks standalone fault removal.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.IDrawing.report

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`recordDrawFault` distinguishes a drawing event by its code, optional subject key and current scene paths. Those paths label the report. They select no drawing behavior.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Each observation keeps one record per distinct event. `drawFaultRows` and `appendInspectionMarkFindings` copy the incoming and added rows in linear time. There is no second scene traversal or sampling limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The returned diagnostics retain any placed scope, time, findings and coverage. If the observation received no events, it returns the original packet, including an absent packet. No GPU resource is involved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`isolates drawing reports across nested views, concurrent scenes and cancellation` in `src/internal/cartoon-drawing/drawCartoonScene.test.ts` calls `report` through the public handle. It checks an empty outer report, independent strand and hatch reports, a renamed mesh and duplicate views.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.IDrawing.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`openDrawing` identifies each active observation by its own collection of findings. Its position and identity in the scene stack determine what to release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

It removes the current observation in constant time. Disposing an earlier observation while another is open takes at most linear work in nesting depth. There is no drawing method or numerical limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Removing the last active entry deletes the scene's symbol slot. A second disposal is harmless. The inspector and `submitDrawCall` release their handles even on failure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`isolates drawing reports across nested views, concurrent scenes and cancellation` in `src/internal/cartoon-drawing/drawCartoonScene.test.ts` releases the newest handle first and then the oldest first. It verifies that the surviving handle still records the renamed object, the other scene stays independent and standalone drawing resumes.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.preparePicture

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`prepareDrawPicture` obtains the production's admitted picture at the requested second. The entry index identifies an occurrence even if several entries name the same shot. No character or object data enters the choice.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

After one production plan, copying the layer clocks costs linear work and space in the number of layers. A single play needs one record. The code reads weights and source clocks from the production without applying a timing model, fitted constant or work limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The result owns its clock records for this output. A new reader or a different second invokes the checked placement path. `readProductionPicture` preserves the reason and underlying errors of a refused plan. The film clock alone suffices for an uncut scene.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`keeps prepared clocks private across edits, missing entries and changed layer records` in `src/internal/cartoon-drawing/drawCartoonScene.test.ts` uses the public export on an edited two-shot dissolve and a plain scene. It changes the public record and the source trim and checks the retained clock and the replacement clock separately.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.IPreparedPicture.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The place function compares the reader, second, entry and shot. `placePlannedLayer` uses the live clock or the specified local shot clock. An absent layer uses the film second directly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A matching clock takes one indexed lookup and one seek. A different shutter time or reader uses `placeDrawLayer` to check the requested occurrence against the current edit. There is no optical method, numerical approximation or cutoff.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The drawing owns the checked copies. A changed public layer's time or live flag cannot change the stored clock. When an entry is missing, `nameUnplacedShot` records the fault and the subject seeks the film clock.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`keeps prepared clocks private across edits, missing entries and changed layer records` in `src/internal/cartoon-drawing/drawCartoonScene.test.ts` checks the public place function on a two-shot transition with different trims, an unplaceable requested shot and an uncut subject at negative zero. It observes the exact sequence of seeks and the missing shot's finding.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.admitControlPasses

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 217 internal modules reachable from `admitDrawControlPasses` for subject words. Words found: character, eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/admitDrawControlPasses.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `admitDrawControlPasses` is tested directly (`internal/draw-session/admitDrawControlPasses.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.admitControlPasses` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.bindAutoMovieDrawSceneSoftProps

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 91 internal modules reachable from `bindDrawnSources`, `mountSoftPropSource` for subject words. Words found: eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/drawn-sources/bindDrawnSources.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `bindDrawnSources` is tested directly (`internal/drawn-sources/bindDrawnSources.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.bindAutoMovieDrawSceneSoftProps` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.blendsTransition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 218 internal modules reachable from `blendsTransition` for subject words. Words found: character, eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/blendsTransition.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `blendsTransition` is tested directly (`internal/draw-session/blendsTransition.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.blendsTransition` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.composeLayers

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 1 internal modules reachable from `composeDrawLayers` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (1 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/draw-session/composeDrawLayers.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `composeDrawLayers` is tested directly (`internal/draw-session/composeDrawLayers.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.composeLayers` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.disturbsPlacedSteps

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 3 internal modules reachable from `disturbsPlacedSteps` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/disturbsPlacedSteps.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Restore such an inspection before placing the subject, run the steps, and install it again."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `disturbsPlacedSteps` is tested directly (`internal/draw-session/readPlacedSteps.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.disturbsPlacedSteps` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.installAutoMovieDraw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 1008 internal modules reachable from `installDraw` for subject words. Words found: character, eye, foot, leaf, leaves, tree, walk. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/installDraw.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `encodeDeepTransfer.ts`, `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 4 internal modules reachable from `readRequestEffects`, `BEAUTY_PASS` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/inspection-identity/readRequestEffects.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Recognize requests for the film's own picture without inspection changes."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readRequestEffects` is tested directly (`internal/inspection-identity/readRequestEffects.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.mixedSources

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 2 internal modules reachable from `readMixedSources` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/readMixedSources.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderDraw.mixedSources` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.observeAutoMoviePlacedInspection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 33 internal modules reachable from `observePlacedInspection` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (33 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/draw-session/observePlacedInspection.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 3 test blocks, among them "reports playback, reverse seek, capture and delivery packets" (`film/AutoMovieRenderFilm.test.ts:35`); "gives the delivery camera and exact output frame to an admitted placed sample and refuses other clocks" (`internal/draw-session/observePlacedInspection.test.ts:32`); "joins the findings of every observation of one placed sample" (`internal/draw-session/observePlacedInspection.test.ts:176`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.placeAutoMovieDrawLayer

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 7 internal modules reachable from `placeDrawLayer` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/placeDrawLayer.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Place a draw subject as one layer of its film picture shows it at an output second: on that layer's own entry clock, never on another entry's."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "places each layer on its own entry's clock before delegating" (`internal/draw-session/placeDrawLayer.test.ts:42`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.planCall

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 10 internal modules reachable from `planDrawCall` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (10 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/draw-session/planDrawCall.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planDrawCall` is tested directly (`internal/draw-session/planDrawCall.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.planCall` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.planLayers

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 8 internal modules reachable from `planDrawLayers` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/planDrawLayers.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planDrawLayers` is tested directly (`internal/draw-session/planDrawLayers.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.planLayers` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.planPicture

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 7 internal modules reachable from `planDrawPicture` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/planDrawPicture.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planDrawPicture` is tested directly (`internal/draw-session/planDrawLayers.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.planPicture` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.prepareInspectionMarks

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 4 internal modules reachable from `prepareDrawInspectionMarks` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/prepareDrawInspectionMarks.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

In `src/draw/AutoMovieRenderDrawPlacement.marks.test.ts`, “forwards binding and read findings” calls the public selector on an empty stage. A request without marks or colour needs no reader. A contact request returns an empty list with binding and sampling warnings. “reports staged load findings” selects forces twice and contacts once per placement on a moving cart. Only the force passes need a load solve. The four placements make four reads.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.preparePlacedScene

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 4 internal modules reachable from `preparePlacedScene` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/preparePlacedScene.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `preparePlacedScene` is tested directly (`internal/draw-session/preparePlacedScene.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderDraw.preparePlacedScene` through the public export on two unrelated inputs.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.reportMarkFindings

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 1 internal modules reachable from `appendInspectionMarkFindings` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/diagnostic-overlays/appendInspectionMarkFindings.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The two tests in `src/draw/AutoMovieRenderDrawPlacement.marks.test.ts` call the public reporter. “forwards binding and read findings” has no base inspection. With no findings there is no packet, then three constraints with one path get distinct keys in order. “reports staged load findings” retains the cart's existing drawing diagnostics, appends the load reader's original causes and coverage, and retains the packet by identity when the requested pass has nothing to add.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.samplePlayedTrails

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 49 internal modules reachable from `samplePlayedTrails` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (49 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/draw-session/samplePlayedTrails.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "The caller must place the drawn second again before observing or painting it."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 2 test blocks, among them "separates a hard cut, restores the present frame and shares one placement per grid time" (`internal/draw-session/samplePlayedTrails.test.ts:24`); "records the played clock and what the owners read of the placed object" (`internal/draw-session/samplePlayedTrails.test.ts:145`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.selectAutoMovieDrawSubject

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDraw.ts` and the 1 internal modules reachable from `selectDrawSubject` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/selectDrawSubject.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderDraw.selectAutoMovieDrawSubject` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.IStagedMarksProps.objectOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`bindingOf` in `src/internal/production-admission/listStagedMarks.ts` calls this resolver with the compiled body's id. The id is opaque. World frames need no model. For every other frame, a returned object supplies a parent and a path in the scene, regardless of the object's class or name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Resolving an id applies no geometric method or numerical threshold. The caller supplies the lookup. The draw asks at most once per distinct body index it reaches, even when four kinds share that body. The returned parent's world matrix maps the staged sample into scene metres. The model's local transform would place the same sample twice and is excluded. No depth or resolution bound limits the lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The resolver lends the scene object for one call to `stagedMarks`. Render never reparents, hides or disposes it. The parent and resolved path stay in the call's local `bindings` map. Returning `undefined` explicitly declares a body with no drawn model. Its marks retain the compiled id and staging coordinates. A body absent from the sample contributes no joint or bone to bind.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

In `src/draw/AutoMovieRenderDraw.stagedMarks.test.ts`, `places staged marks` counts one resolver invocation across all four kinds, checks each nested path and verifies positions despite a model-local translation of 99 m. In `draws unbound staged contacts`, a buoy keeps its own id and a 0.1 m contact height when the resolver returns no model. A resolver that throws on access protects the absent-body case.

- satisfied: true

# src/draw/AutoMovieRenderDraw.ts#AutoMovieRenderDraw.stagedMarks

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`readStagedMarks` forwards the selected kinds to the film's `listStagedMarks`. That code uses the rig's parent indices and sampled frames, active relation indices, fixed frame transforms and load variants. The lookup by body id only binds the drawn parent and its inspection path. `frameOfLink` reads the sample, `isDisplayed` checks ancestry and visibility, and `segmentOf` distinguishes repeated names in tree order. None picks a pose, role or model by name. An unbound model uses the staging axes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The three position and four quaternion entries per link come from the staged sample. The code composes those frames with their drawn parent. It reads the camera's existing projection, whose vertical coefficient maps a span of two normalized units to the image height. Dividing two by that coefficient gives metres per image for an orthographic view, or metres per image at unit depth for a perspective view. Multiplying by absolute camera depth in the latter case also handles cropped views. No pixel count enters this arithmetic. The quarter-height rule comes from [Marks](../../docs/instrument.md#marks). The film's four RGB legend colors and three significant digits for the maximum in newtons affect only display. `AutoMovieGeometryMath.hypot` measures each nonzero force once. An unrepresentable magnitude yields a range finding and leaves the remaining scale intact. Work grows with visited links, relation frames, load slots and output, plus each marked body's ancestry, each visited name frontier and the sibling scans for ambiguous names or unnamed nodes. There is no iteration cap.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The caller owns the scene and camera. Refreshing their world matrices follows their current transforms. The body bindings, frontier map, active indices, selected loads and errors live for one call. No GPU resource, listener or external handle is created. Only a force request reads the load array. `null` contributes nothing, while an unknown load names its missing input at the available fixed frame. Absent, short, long, sparse or inactive load data return findings beside the remaining marks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`src/draw/AutoMovieRenderDraw.stagedMarks.test.ts` imports the public namespace. “places staged marks” checks a three-link rig on a rotated and translated parent in a cropped perspective view. “draws unbound staged contacts” uses a single link and a getter that fails on unsolicited load reads. “keeps staged force direction” compares extreme newton scales in an orthographic view and the film's marks. “reports staged load omissions” checks a two-link latch, partial output, offending paths and preservation of the original error in a diagnostic packet. Every result provides an array, including the absent-body case.

- satisfied: true
