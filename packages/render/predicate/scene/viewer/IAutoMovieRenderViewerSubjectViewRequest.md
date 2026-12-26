# src/scene/viewer/IAutoMovieRenderViewerSubjectViewRequest.ts#IAutoMovieRenderViewerSubjectViewRequest.resolveForCamera

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderViewerSubjectViewRequest.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/viewer/IAutoMovieRenderViewerSubjectViewRequest.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

“Resolves the current eye” in `scene/camera/AutoMovieRenderSubjectViewpoint.test.ts` transforms the origin inside `resolveForCamera`. A 480-row front view and a 512-row side view both see it one metre ahead before the renderer runs. The failed-inspection case also verifies that a rejected resolution stops the draw and encoding.

- satisfied: true
