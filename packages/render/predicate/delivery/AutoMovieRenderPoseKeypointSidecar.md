# src/delivery/AutoMovieRenderPoseKeypointSidecar.ts#AutoMovieRenderPoseKeypointSidecar.plan

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderPoseKeypointSidecar.ts` and the 6 internal modules reachable from `planPoseKeypointSidecar` for subject words. Words found: actor, actors. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (6 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/capture-evidence/planPoseKeypointSidecar.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planPoseKeypointSidecar` is tested directly (`internal/capture-evidence/planPoseKeypointSidecar.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderPoseKeypointSidecar.plan` through the public export on two unrelated inputs.

- satisfied: false

# src/delivery/AutoMovieRenderPoseKeypointSidecar.ts#AutoMovieRenderPoseKeypointSidecar.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderPoseKeypointSidecar.ts` and the 1 internal modules reachable from `serializePoseKeypointSidecar` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/capture-evidence/serializePoseKeypointSidecar.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderPoseKeypointSidecar.render` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false
