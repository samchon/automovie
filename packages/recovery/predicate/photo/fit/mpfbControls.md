# src/photo/fit/mpfbControls.ts#mpfbControls

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/mpfbControls.ts:11` hands the work to `PHOTO_MPFB_MODIFIERS`. No file of its chain (1 files and 14 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/mpfbControls.ts:11` hands the work to `PHOTO_MPFB_MODIFIERS`. Unproven. The chain (1 files and 14 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/mpfbControls.ts:11` hands the work to `PHOTO_MPFB_MODIFIERS`. A search of its chain (1 files and 14 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`mpfbControls.test.ts` asserts the exported rows, another document's sliders and refused settings. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
