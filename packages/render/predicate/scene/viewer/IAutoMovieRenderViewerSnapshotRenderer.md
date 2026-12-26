# src/scene/viewer/IAutoMovieRenderViewerSnapshotRenderer.ts#IAutoMovieRenderViewerSnapshotRenderer.ISnapshotCanvas.toDataURL

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderViewerSnapshotRenderer.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/viewer/IAutoMovieRenderViewerSnapshotRenderer.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

In `scene/camera/AutoMovieRenderSubjectViewpoint.test.ts`, “resolves the current eye” passes a canvas port to both capture operations. It checks the default PNG request, JPEG at quality 0.75 and the unchanged data URL even when the host returns PNG. “Keeps the first failed inspection operation” reaches an encoding failure only after a successful draw.

- satisfied: true

# src/scene/viewer/IAutoMovieRenderViewerSnapshotRenderer.ts#IAutoMovieRenderViewerSnapshotRenderer.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderViewerSnapshotRenderer.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/viewer/IAutoMovieRenderViewerSnapshotRenderer.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The current-eye test in `scene/camera/AutoMovieRenderSubjectViewpoint.test.ts` checks which scene and camera enter the renderer at yaw 0 and 90 degrees. Each draw changes the canvas width before capture reads it. In the failed-inspection test, a render error survives by identity and the canvas is never encoded.

- satisfied: true
