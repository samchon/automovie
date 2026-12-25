# src/photo/runtime/structures/IPhotoDetectorSession.ts#IPhotoDetectorSession.detect

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSession.ts:30` declares it. The host implements it; the declaration states the detection or typed failure it returns.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSession.ts:30` declares it. Unproven. What the library does when a host implementation returns non-finite or malformed data was not traced for this method. Repair: check the returned data and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSession.ts:30` declares it. A search of its chain (no further implementation file) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSession.ts:30` declares it. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetectorSession.ts#IPhotoDetectorSession.close

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSession.ts:38` declares it. The host implements it; it releases the session and has no numeric method.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSession.ts:38` declares it. Unproven. What the library does when a host implementation returns non-finite or malformed data was not traced for this method. Repair: check the returned data and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSession.ts:38` declares it. A search of its chain (no further implementation file) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSession.ts:38` declares it. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
