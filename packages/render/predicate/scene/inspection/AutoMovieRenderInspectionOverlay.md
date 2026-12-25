# src/scene/inspection/AutoMovieRenderInspectionOverlay.ts#AutoMovieRenderInspectionOverlay.createDiagnosticOverlay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/AutoMovieRenderInspectionOverlay.ts` and the 46 internal modules reachable from `createInspectionDiagnosticOverlay` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/diagnostic-overlays/createInspectionDiagnosticOverlay.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 2 test blocks, among them "reads opaque blockers and side clipping through the mounted film without a renderer" (`internal/camera-inspection/precheckCamera.test.ts:248`); "draws route failures, fallback motion refusals and timed constraint warnings" (`internal/diagnostic-overlays/createInspectionDiagnosticOverlay.test.ts:185`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/inspection/AutoMovieRenderInspectionOverlay.ts#AutoMovieRenderInspectionOverlay.createDots

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/AutoMovieRenderInspectionOverlay.ts` and the 19 internal modules reachable from `createInspectionDots` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/diagnostic-overlays/createInspectionDots.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderInspectionOverlay.createDots` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false
