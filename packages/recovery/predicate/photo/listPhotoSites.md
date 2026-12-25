# src/photo/listPhotoSites.ts#listPhotoSites

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/listPhotoSites.ts:11` hands the work to `listPhotoMarks`. No file of its chain cites a work, yet it fixes numbers such as `8` at `src/internal/photo-measure/PHOTO_ROTATION_ERROR.ts:2`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/listPhotoSites.ts:11` hands the work to `listPhotoMarks`. Unproven. The chain (3 files and 53 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/listPhotoSites.ts:11` hands the work to `listPhotoMarks`. A search of its chain (3 files and 53 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/listPhotoSites.ts:11` hands the work to `listPhotoMarks`. `measureSubject.test.ts` checks one declaration and no refusal. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
