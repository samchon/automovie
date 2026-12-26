# src/photo/measurePart.ts#measurePart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/measurePart.ts:24` hands the work to `measurePhotoPart`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/photo-part/estimatePhotoPartPose.ts:36`, `180` at `src/internal/photo-part/estimatePhotoPartPose.ts:100`, `180` at `src/internal/photo-part/projectPhotoPartSpan.ts:22` was not traced to them across 5 files and 364 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/measurePart.ts:24` hands the work to `measurePhotoPart`. `estimatePhotoPartPose.ts:99` and `readPhotoSites.ts:18` require finite points, and each unread field is named in `omissions` with its reason.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/measurePart.ts:24` hands the work to `measurePhotoPart`. A search of its chain (5 files and 364 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`measurePart.test.ts` varies view angle, corner numbering, hidden corners, scale and limits with known edges. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
