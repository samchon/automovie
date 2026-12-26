# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.bind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderStyle.ts` and the 2 internal modules reachable from `bindRenderStyle` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/cartoon-drawing/bindRenderStyle.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 6 test blocks, among them "draws a scene without a style, or with the realistic one, once in its own materials" (`internal/cartoon-drawing/drawCartoonScene.test.ts:94`); "wears cartoon copies, leaves clear glass and hides omitted detail, then draws the bodies" (`internal/cartoon-drawing/drawCartoonScene.test.ts:106`); "fills the uniforms of a deformation and of a cutout before the bodies are drawn" (`internal/cartoon-drawing/drawCartoonScene.test.ts:128`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.describe

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderStyle.ts` and the 1 internal modules reachable from `MESH_CARTOON_FORMS` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/cartoon-drawing/MESH_CARTOON_FORMS.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "The maker of a mesh says it once."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "counts a morph region as its part, and tells bodies, masses and flat ones apart" (`internal/cartoon-drawing/collectCartoonUnits.test.ts:28`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false
