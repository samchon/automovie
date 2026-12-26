# src/photo/fit/IControl.ts#IControl.modifier

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IControl.ts:4`: Its doc comment says: "The setting's name in the program that reads the document."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IControl.ts:4`: unproven. No check was traced that refuses a broken or non-finite `modifier`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IControl.ts:4`: a data member of `IControl`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/fit/IControl.ts:4`: the public tests of this type (`src/photo/fit/mpfbControls.test.ts`) never name `modifier`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/fit/IControl.ts#IControl.initial

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IControl.ts:5`: Its unit and range are not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IControl.ts:5`: unproven. No check was traced that refuses a broken or non-finite `initial`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IControl.ts:5`: a data member of `IControl`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/mpfbControls.test.ts:23` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IControl.ts#IControl.error

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IControl.ts:6`: Which error it is and in which unit is not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IControl.ts:6`: unproven. No check was traced that refuses a broken or non-finite `error`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IControl.ts:6`: a data member of `IControl`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/mpfbControls.test.ts:24` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IControl.ts#IControl.value

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IControl.ts:7`: Its unit and range are not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IControl.ts:7`: unproven. No check was traced that refuses a broken or non-finite `value`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IControl.ts:7`: a data member of `IControl`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/mpfbControls.test.ts:12` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
