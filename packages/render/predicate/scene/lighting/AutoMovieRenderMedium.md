# src/scene/lighting/AutoMovieRenderMedium.ts#AutoMovieRenderMedium.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderMedium.ts` and the 2 internal modules reachable from `applySceneMedia` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/volumetric-lighting/applySceneMedia.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Exported, and separate from `buildScene`, for the reason `applySceneFog` is: a production that assembles its own scene graph attaches the film's media through this one call."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `applySceneMedia` is tested directly (`internal/film-compositing/drawFilmResponseStage.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderMedium.apply` through the public export on two unrelated inputs.

- satisfied: false
