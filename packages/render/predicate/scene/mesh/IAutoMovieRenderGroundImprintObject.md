# src/scene/mesh/IAutoMovieRenderGroundImprintObject.ts#IAutoMovieRenderGroundImprintObject.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/IAutoMovieRenderGroundImprintObject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/mesh/IAutoMovieRenderGroundImprintObject.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Exercised through a public export: `prepareGroundImprintMesh.test.ts` applies seconds forward and back and after disposal ; verified by CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/mesh/IAutoMovieRenderGroundImprintObject.ts#IAutoMovieRenderGroundImprintObject.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/IAutoMovieRenderGroundImprintObject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Detach the mesh and release its geometry; idempotent."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `prepareGroundImprintMesh.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderGroundImprintObject`, on two unrelated scenes.

- satisfied: false
