# src/inspector/IAutoMovieViewerInspectorPanel.ts#IAutoMovieViewerInspectorPanel.applies

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Asked with the context again when a report it read changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw replaces that panel with its error and keeps the others.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection-ui/InspectorSection.test.ts` and `readInspectorHeading.test.ts` call internal components; the public page is not rendered. Repair: render `AutoMovieViewerInspectorPage` with a host panel.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorPanel.ts#IAutoMovieViewerInspectorPanel.note

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Read beside the heading also while closed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw replaces that panel with its error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection-ui/InspectorSection.test.ts` and `readInspectorHeading.test.ts` call internal components; the public page is not rendered. Repair: render `AutoMovieViewerInspectorPage` with a host panel.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorPanel.ts#IAutoMovieViewerInspectorPanel.open

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Decides the section only until the person opens or closes it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw replaces that panel with its error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection-ui/InspectorSection.test.ts` and `readInspectorHeading.test.ts` call internal components; the public page is not rendered. Repair: render `AutoMovieViewerInspectorPage` with a host panel.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorPanel.ts#IAutoMovieViewerInspectorPanel.IContext.chooseView

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Selects which request view the View panel and commands change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/inspection-ui/InspectorPage.tsx:146` caps the chosen index above but not below, so a negative or NaN index names no view. Repair: refuse it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

State belongs to one page.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection-ui/InspectorSection.test.ts` and `readInspectorHeading.test.ts` call internal components; the public page is not rendered. Repair: render `AutoMovieViewerInspectorPage` with a host panel.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorPanel.ts#IAutoMovieViewerInspectorPanel.IContext.refine

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Turns delivery sampling of a paused picture on or off and reaches the scene's `refine`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes a boolean.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

State belongs to one page.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection-ui/InspectorSection.test.ts` and `readInspectorHeading.test.ts` call internal components; the public page is not rendered. Repair: render `AutoMovieViewerInspectorPage` with a host panel.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorPanel.ts#IAutoMovieViewerInspectorPanel.IContext.showWitnesses

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Shows or hides witness cubes without stopping checks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes a boolean.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

State belongs to one page.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection-ui/InspectorSection.test.ts` and `readInspectorHeading.test.ts` call internal components; the public page is not rendered. Repair: render `AutoMovieViewerInspectorPage` with a host panel.

- satisfied: false
