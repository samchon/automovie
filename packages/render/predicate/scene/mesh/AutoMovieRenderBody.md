# src/scene/mesh/AutoMovieRenderBody.ts#AutoMovieRenderBody.bind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderBody.ts` and the 248 internal modules reachable from `bindStagedBody` for subject words. Words found: eye, foot, leaf, leaves, rider, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: DirectXTex, FCL, Godot, Humanoit, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/skeletal-pose/bindStagedBody.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`), `DRAW_BINDING_HOOKS` (`src/internal/skeletal-pose/DRAW_BINDING_HOOKS.ts:7`) and 8 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `bindStagedBody` is tested directly (`internal/skeletal-pose/bindStagedBody.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderBody.bind` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/mesh/AutoMovieRenderBody.ts#AutoMovieRenderBody.solids

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderBody.ts` and the 3 internal modules reachable from `modelRigSolids` for subject words. Words found: tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (3 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/rig-drawing/modelRigSolids.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `modelRigSolids` is tested directly (`internal/rig-drawing/modelRigSolids.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderBody.solids` through the public export on two unrelated inputs.

- satisfied: false
