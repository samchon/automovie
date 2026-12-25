# src/picture/AutoMovieRenderPicture.ts#AutoMovieRenderPicture.compareRasters

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/picture/AutoMovieRenderPicture.ts` and the 1 internal modules reachable from `compareRasters` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (1 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/raster-processing/compareRasters.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `compareRasters` is tested directly (`internal/raster-processing/compareRasters.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderPicture.compareRasters` through the public export on two unrelated inputs.

- satisfied: false

# src/picture/AutoMovieRenderPicture.ts#AutoMovieRenderPicture.decodeRasterPng

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/picture/AutoMovieRenderPicture.ts` and the 14 internal modules reachable from `decodeRasterPng` for subject words. Words found: walk. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (14 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/raster-processing/decodeRasterPng.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 3 test blocks, among them "writes every still, sheet and record in order under the round's root" (`capture/AutoMovieRenderCapture.test.ts:1168`); "records a failed cell and marks it on the sheet without stopping the run" (`capture/AutoMovieRenderCapture.test.ts:1437`); "writes a graphics plate with alpha beside an opaque beauty still" (`capture/AutoMovieRenderCapture.test.ts:1555`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/picture/AutoMovieRenderPicture.ts#AutoMovieRenderPicture.encodeRasterPng

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/picture/AutoMovieRenderPicture.ts` and the 7 internal modules reachable from `encodeRasterPng` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (7 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/raster-processing/encodeRasterPng.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 3 test blocks, among them "writes a graphics plate with alpha beside an opaque beauty still" (`capture/AutoMovieRenderCapture.test.ts:1555`); "pairs file video frames with source stills by time and refuses an unpairable request" (`capture/AutoMovieRenderCapture.test.ts:1681`); "pairs, measures and sheets two rounds, keeping unmatched cells and distinct witnesses apart" (`internal/capture-host/compareRounds.test.ts:38`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/picture/AutoMovieRenderPicture.ts#AutoMovieRenderPicture.encodeSamplePng

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/picture/AutoMovieRenderPicture.ts` and the 10 internal modules reachable from `encodeSamplePng` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (10 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/raster-processing/encodeSamplePng.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `encodeSamplePng` is tested directly (`internal/raster-processing/encodeSamplePng.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderPicture.encodeSamplePng` through the public export on two unrelated inputs.

- satisfied: false

# src/picture/AutoMovieRenderPicture.ts#AutoMovieRenderPicture.hashRasterImage

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/picture/AutoMovieRenderPicture.ts` and the 2 internal modules reachable from `hashRasterImage` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/raster-processing/hashRasterImage.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "writes every still, sheet and record in order under the round's root" (`capture/AutoMovieRenderCapture.test.ts:1168`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/picture/AutoMovieRenderPicture.ts#AutoMovieRenderPicture.labelBox

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/picture/AutoMovieRenderPicture.ts` and the 7 internal modules reachable from `readRasterLabelBox` for subject words. Words found: character. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (7 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/raster-processing/readRasterLabelBox.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readRasterLabelBox` is tested directly (`internal/raster-processing/readRasterLabelBox.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderPicture.labelBox` through the public export on two unrelated inputs.

- satisfied: false

# src/picture/AutoMovieRenderPicture.ts#AutoMovieRenderPicture.stampRasterLabel

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/picture/AutoMovieRenderPicture.ts` and the 9 internal modules reachable from `stampRasterLabel` for subject words. Words found: character. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (9 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/raster-processing/stampRasterLabel.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `stampRasterLabel` is tested directly (`internal/raster-processing/stampRasterLabel.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderPicture.stampRasterLabel` through the public export on two unrelated inputs.

- satisfied: false
