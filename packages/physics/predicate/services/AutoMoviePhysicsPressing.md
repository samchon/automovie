# src/services/AutoMoviePhysicsPressing.ts#AutoMoviePhysicsPressing.press

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `press` to `src/internal/loose-simulation/pressMaterials.ts:13` and `prepareLayers.ts`. It reads the two declared materials, a force and an area.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Measured rows are read as an elastic foundation, Johnson, Contact Mechanics, 1985, section 4.3 (`prepareLayers.ts:8-9`). Without rows the depth is the declared compliance times the load (`pressMaterials.ts:23`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Each material is read by itself, so their order only swaps the answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`pressMaterials.ts` now reports a `range` finding for a negative or non-finite force, while a `null` material still gives depth 0 with no finding (as callers depend on rigid undeclared sides producing no warning). Repair: decide whether absent materials should warn and update callers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsPressing.test.ts` now covers force/length/area/row dimensional rescaling and negative/non-finite force refusal, but has not been run on CI on the current head. Repair: run CI on the current head.

- satisfied: false
