# src/film/AutoMovieRenderSequence.ts#AutoMovieRenderSequence.plan

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderSequence.ts` and the 28 internal modules reachable from `planRenderSequence` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/chunked-sequence/planRenderSequence.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planRenderSequence` is tested directly (`internal/chunked-sequence/planRenderSequence.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSequence.plan` through the public export on two unrelated inputs.

- satisfied: false

# src/film/AutoMovieRenderSequence.ts#AutoMovieRenderSequence.planChunked

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderSequence.ts` and the 238 internal modules reachable from `planChunkedRenderSequence` for subject words. Words found: character, eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/chunked-sequence/planChunkedRenderSequence.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planChunkedRenderSequence` is tested directly (`internal/chunked-sequence/planChunkedRenderSequence.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSequence.planChunked` through the public export on two unrelated inputs.

- satisfied: false

# src/film/AutoMovieRenderSequence.ts#AutoMovieRenderSequence.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderSequence.ts` and the 2 internal modules reachable from `renderChunkedSequence` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/chunked-sequence/renderChunkedSequence.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `renderChunkedSequence` is tested directly (`internal/chunked-sequence/renderChunkedSequence.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSequence.render` through the public export on two unrelated inputs.

- satisfied: false

# src/film/AutoMovieRenderSequence.ts#AutoMovieRenderSequence.renderAndSee

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderSequence.ts` and the 31 internal modules reachable from `renderChunkedSequenceAndSee` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/chunked-sequence/renderChunkedSequenceAndSee.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSequence.renderAndSee` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false
