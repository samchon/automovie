# src/timing/AutoMovieRenderFrameGrid.ts#AutoMovieRenderFrameGrid.last

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/timing/AutoMovieRenderFrameGrid.ts` and the 4 internal modules reachable from `lastPresentationFrame` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/encoded-timing/lastPresentationFrame.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

In `timing/AutoMovieRenderScrub.test.ts`, “keeps encoded stills and the closing preview on their respective clocks” calls `last` on a partial last frame at 4 Hz and four complete frames at 24000/1001 Hz. It expects closing indices 3 and 4. “Distinguishes an empty grid interval” checks that zero duration leaves only presentation index 0.

- satisfied: true

# src/timing/AutoMovieRenderFrameGrid.ts#AutoMovieRenderFrameGrid.nearest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/timing/AutoMovieRenderFrameGrid.ts` and the 4 internal modules reachable from `nearestPresentationFrame` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/encoded-timing/nearestPresentationFrame.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

“Keeps encoded stills and the closing preview on their respective clocks” in `timing/AutoMovieRenderScrub.test.ts` seeks forward, backward and repeatedly on the quarter-second and 1001/24000-second grids. For each, `nearest` returns the closing index at the exact end and the last encoded index immediately before it.

- satisfied: true

# src/timing/AutoMovieRenderFrameGrid.ts#AutoMovieRenderFrameGrid.time

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/timing/AutoMovieRenderFrameGrid.ts` and the 4 internal modules reachable from `readPresentationFrameTime` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/encoded-timing/readPresentationFrameTime.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The closing-preview test in `timing/AutoMovieRenderScrub.test.ts` compares `time` with independently enumerated stills for 0.7 s at 4 Hz and 1001/6000 s at 24000/1001 Hz. Both closing indices return the supplied duration exactly, including when the next grid tick would overshoot it.

- satisfied: true
