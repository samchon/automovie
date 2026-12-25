# src/photo/recordFit.ts#recordFit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/recordFit.ts:17` hands the work to `recordPhotoFit`. No file of its chain cites a work, yet it fixes numbers such as `16` at `src/internal/photo-part/checksumPhotoRecord.ts:11`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/recordFit.ts:17` hands the work to `recordPhotoFit`. It answers `null` for a changed document, a broken record or a value that the document lacks, as `recordFit.test.ts` asserts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/recordFit.ts:17` hands the work to `recordPhotoFit`. A search of its chain (8 files and 282 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`recordFit.test.ts` follows edits on a lamp and a portrait record and asserts refusals. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
