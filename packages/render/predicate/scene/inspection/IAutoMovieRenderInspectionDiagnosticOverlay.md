# src/scene/inspection/IAutoMovieRenderInspectionDiagnosticOverlay.ts#IAutoMovieRenderInspectionDiagnosticOverlay.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionDiagnosticOverlay.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). The handle comes from `AutoMovieRenderInspectionOverlay.createDiagnosticOverlay`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Exercised through a public export: `createInspectionDiagnosticOverlay.test.ts` and `precheckCamera.test.ts` retire overlays of different scenes ; verified by CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/inspection/IAutoMovieRenderInspectionDiagnosticOverlay.ts#IAutoMovieRenderInspectionDiagnosticOverlay.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionDiagnosticOverlay.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/inspection/IAutoMovieRenderInspectionDiagnosticOverlay.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). The handle comes from `AutoMovieRenderInspectionOverlay.createDiagnosticOverlay`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Exercised through a public export: `createInspectionDiagnosticOverlay.test.ts` and `precheckCamera.test.ts` render contacts, route failures and blockers of different scenes ; verified by CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true
