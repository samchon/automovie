# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.frameRate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderVideo.ts` and the 4 internal modules reachable from `readVideoFrameRate` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (4 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/video-rendering/readVideoFrameRate.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readVideoFrameRate` is tested directly (`internal/video-rendering/readVideoFrameRate.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderVideo.frameRate` through the public export on two unrelated inputs.

- satisfied: false

# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.planAlphaWrap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderVideo.ts` and the 5 internal modules reachable from `planVideoAlphaWrap` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/video-rendering/planVideoAlphaWrap.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planVideoAlphaWrap` is tested directly (`internal/video-rendering/planVideoAlphaWrap.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderVideo.planAlphaWrap` through the public export on two unrelated inputs.

- satisfied: false

# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.planVideoEncoding

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderVideo.ts` and the 20 internal modules reachable from `planVideoEncoding` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/video-rendering/planVideoEncoding.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `planVideoEncoding` is tested directly (`internal/video-rendering/planVideoEncoding.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderVideo.planVideoEncoding` through the public export on two unrelated inputs.

- satisfied: false

# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderVideo.ts` and the 21 internal modules reachable from `renderVideoSpec` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/video-rendering/renderVideoSpec.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "The host also owns file and task cleanup when capture or encoding fails."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `renderVideoSpec` is tested directly (`internal/video-rendering/renderVideoSpec.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderVideo.render` through the public export on two unrelated inputs.

- satisfied: false

# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.renderAndSee

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderVideo.ts` and the 22 internal modules reachable from `renderVideoSpecAndSee` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/video-rendering/renderVideoSpecAndSee.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderVideo.renderAndSee` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.renderDrawnVideo

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/video-rendering/renderDrawnVideo.ts:671` measures lip-sync (`src/internal/dialogue-audio/measureDialogueLipSync.ts`), so its call path speaks of lips and of each actor's open sound. Repair: move that measure to the film or sound owner and pass its result in.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/video-rendering/renderDrawnVideo.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `renderDrawnVideo` is tested directly (`internal/video-rendering/renderDrawnVideo.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderVideo.renderDrawnVideo` through the public export on two unrelated inputs.

- satisfied: false

# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.renderPreview

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/delivery/AutoMovieRenderVideo.ts` and the 34 internal modules reachable from `renderPreview` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/video-rendering/renderPreview.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Give each overlapping preview its own draw session so that the framing prepared over one preview's interval stays available through its last sample."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `renderPreview` is tested directly (`internal/video-rendering/renderPreview.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderVideo.renderPreview` through the public export on two unrelated inputs.

- satisfied: false
