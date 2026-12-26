# src/scene/viewer/IAutoMovieRenderFramebufferRenderer.ts#IAutoMovieRenderFramebufferRenderer.IFramebufferContext.getContext

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderFramebufferRenderer.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/viewer/IAutoMovieRenderFramebufferRenderer.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The physical-scissor case in `scene/viewer/AutoMovieRenderSceneFramebuffer.test.ts` calls `AutoMovieRenderFilmDisplay.reduce` on a 48 by 32 target and a 32 by 80 target. Its injected context distinguishes the device scissor from the renderer's logical box. Both successful reduction and a thrown draw rebind the physical box before returning the borrowed target's original scissor state.

- satisfied: true
