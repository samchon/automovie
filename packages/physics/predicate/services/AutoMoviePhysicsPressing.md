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

`pressMaterials.ts:17` turns a negative or `NaN` force into 0, and `:22-23` gives a `null` material depth 0, so it is rigid. Neither is told. Repair: tell a `range` finding for a force that is not finite or is negative, and a `missing` finding for an absent material.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsPressing.test.ts` has four cases and no rescaling of force, area and row units. Repair: add a dimensional rescaling case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
