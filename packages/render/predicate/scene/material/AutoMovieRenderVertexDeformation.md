# src/scene/material/AutoMovieRenderVertexDeformation.ts#AutoMovieRenderVertexDeformation.inherit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderVertexDeformation.ts` and the 3 internal modules reachable from `installVertexDeformations`, `readVertexDeformations` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (3 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/vertex-deformation/installVertexDeformations.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "A pass that swaps the mesh's material calls this for its own material, or it draws the mesh where beauty does not."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `installVertexDeformations` is tested directly (`internal/skeletal-pose/evaluateSkinPose.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderVertexDeformation.inherit` through the public export on two unrelated inputs.

- satisfied: false
