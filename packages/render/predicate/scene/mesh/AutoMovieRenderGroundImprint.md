# src/scene/mesh/AutoMovieRenderGroundImprint.ts#AutoMovieRenderGroundImprint.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderGroundImprint.ts` and the 2 internal modules reachable from `prepareGroundImprintMesh` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/ground-imprint/prepareGroundImprintMesh.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 2 test blocks, among them "draws a rectangle off the grid out to the next samples, and names the sides" (`internal/ground-imprint/prepareGroundImprintMesh.test.ts:104`); "refuses a rectangle without a cell or a spacing, and detaches on dispose" (`internal/ground-imprint/prepareGroundImprintMesh.test.ts:124`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true
