# src/inspector/IAutoMovieViewerInspectorReports.ts#IAutoMovieViewerInspectorReports.read

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns the newest published value, or the kind's initial one before the first or after clearing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An unknown kind gives its own initial value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Each page's store is its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Read publicly only for one kind through `useReport` in `InspectorSection.test.ts`; newest, initial and cleared values are tested in the internal `createInspectorReportStore.test.ts`. Repair: cover them through a public store.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorReports.ts#IAutoMovieViewerInspectorReports.subscribe

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Listeners of a kind hear each other value of that kind only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Returns its release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/inspection/createInspectorReportStore.ts:12` calls listeners in one loop, so a throwing listener stops the others. Repair: call all, then rethrow.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/createInspectorReportStore.test.ts` calls the internal helper, not this member (it covers listeners of one kind; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a public store on unrelated inputs.

- satisfied: false
