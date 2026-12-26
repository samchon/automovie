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

`pressMaterials.ts` tells a negative or non-finite force and an area that is not above 0 as `range`, a pressure beyond the measured rows with the greatest measured one, and under a load each side whose material is `null` as `missing`. That side gives way by nothing. A side that is rigid on purpose has a material without rows and compliance, as `sinkContacts.ts` in kinematics gives a frame without a site.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsPressing.test.ts` covers pressure invariance, compliance, force/length/area/row dimensional rescaling, `"range"` findings for negative/non-finite loads and zero area, and `"missing"` for either or both sides without a material, but not for a rigid one or without a load.

- satisfied: true
