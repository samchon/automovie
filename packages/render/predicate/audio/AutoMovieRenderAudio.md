# src/audio/AutoMovieRenderAudio.ts#AutoMovieRenderAudio.admitDialogue

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/audio/AutoMovieRenderAudio.ts` and the 6 internal modules reachable from `admitFilmDialogue` for subject words. Words found: actor, actors, lip, speech. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Speaker, viseme and lip words belong to the film's `voices` reader and the lip-sync finding, which this unit hands on without computing a mouth; they are judged on `IAutoMovieRenderDrawScene.voices` and `measureDialogueLipSync`. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (6 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/dialogue-audio/admitFilmDialogue.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `admitFilmDialogue` is tested directly (`internal/dialogue-audio/admitFilmDialogue.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderAudio.admitDialogue` through the public export on two unrelated inputs.

- satisfied: false

# src/audio/AutoMovieRenderAudio.ts#AutoMovieRenderAudio.encodeWavPcm16

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/audio/AutoMovieRenderAudio.ts` and the 1 internal modules reachable from `encodeWave` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (1 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/dialogue-audio/encodeWave.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `encodeWave` is tested directly (`internal/dialogue-audio/encodeWave.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderAudio.encodeWavPcm16` through the public export on two unrelated inputs.

- satisfied: false

# src/audio/AutoMovieRenderAudio.ts#AutoMovieRenderAudio.measureDialogueLipSync

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Its name and result speak of lips and of each actor's open sound (`src/internal/dialogue-audio/measureDialogueLipSync.ts`), and it measures rather than draws. Repair: move the sound-to-channel synchronisation measure to the film or sound owner and keep render to the drawn frames.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/dialogue-audio/measureDialogueLipSync.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `measureDialogueLipSync` is tested directly (`internal/dialogue-audio/measureDialogueLipSync.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderAudio.measureDialogueLipSync` through the public export on two unrelated inputs.

- satisfied: false

# src/audio/AutoMovieRenderAudio.ts#AutoMovieRenderAudio.mixFilmSound

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/audio/AutoMovieRenderAudio.ts` and the 8 internal modules reachable from `mixFilmSound` for subject words. Words found: actor, actors, lip, speech. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Speaker, viseme and lip words belong to the film's `voices` reader and the lip-sync finding, which this unit hands on without computing a mouth; they are judged on `IAutoMovieRenderDrawScene.voices` and `measureDialogueLipSync`. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (8 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/dialogue-audio/mixFilmSound.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`src/audio/AutoMovieRenderAudio.test.ts` calls `AutoMovieRenderAudio.mixFilmSound` through the public export at 30000/1001 and 24 fps. It checks silent WAVE samples with no reads and one loudness warning, and an audible cue with one read, the requested integrated level and no warnings.

- satisfied: true

# src/audio/AutoMovieRenderAudio.ts#AutoMovieRenderAudio.mixFilmPcm

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/audio/AutoMovieRenderAudio.ts` and the internal modules reachable from `mixFilmPcm` for subject words. No branch or table chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads declared recordings once through the injected host reader and delegates mixing to `AutoMovieFilmSound.mixFilm`, returning interleaved float32 PCM directly without WAVE serialization or hashing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`src/audio/AutoMovieRenderAudio.test.ts` calls `AutoMovieRenderAudio.mixFilmPcm` through the public export at 30000/1001 and 24 fps, verifying silent and audible float32 PCM parity with `AutoMovieRenderAudio.mixFilmSound` without WAVE serialization or SHA-256 hashing.

- satisfied: true
