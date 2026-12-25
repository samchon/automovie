# src/photo/runtime/structures/PHOTO_DETECTOR_FAILURE_REASONS.ts#PHOTO_DETECTOR_FAILURE_REASONS

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/PHOTO_DETECTOR_FAILURE_REASONS.ts:13`: Its doc comment says: "Why the photo detectors refuse or fail. - `model`: a model file or engine is missing, off the page's origin or differs from its pin. - `backend`: the requested backend could not start. - `budget`: the…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/PHOTO_DETECTOR_FAILURE_REASONS.ts:13`: unproven. No check was traced that refuses a broken or non-finite `PHOTO_DETECTOR_FAILURE_REASONS`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/PHOTO_DETECTOR_FAILURE_REASONS.ts:13`: a data member of `PHOTO_DETECTOR_FAILURE_REASONS`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/PHOTO_DETECTOR_FAILURE_REASONS.ts:13`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
