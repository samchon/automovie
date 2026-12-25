# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.flexuralRigidity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cloth-properties/clothFlexuralRigidity.ts:15-22` reads an areal density, a gravity and a bending length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Peirce's cantilever law, Journal of the Textile Institute 21, 1930 (`clothFlexuralRigidity.ts:11-13`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of three numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`clothFlexuralRigidity.ts:20` returns 0, a limp sheet, for refused input with no finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClothProperties.test.ts` rescales the law, but the refused inputs of this export have no finding to verify. Repair: add both. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.bendingLength

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cloth-properties/clothBendingLength.ts:18-25` reads an areal density, a gravity and a rigidity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse of Peirce's law, cited at `clothBendingLength.ts:14-16`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function, using the package's deterministic `pow`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`clothBendingLength.ts:23` returns 0 for refused input with no finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The refused inputs of this export have no finding to verify. Repair: add both. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/services/AutoMoviePhysicsClothProperties.ts:3` and `:167-169` type the result as `AutoMoviePhysicsGarmentSheet.ICloth`, and the doc speaks of fabric. The path names a kind of object, a garment sheet. Repair: return a sheet material record that names no garment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Peirce's law for bending and water density for an unstated thickness, stated at `src/internal/cloth-properties/prepareClothProperties.ts:86-99` with findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Each value is resolved by itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`:163` promises named findings for any omitted input, but an omitted `warp`, `weft` or `shear` becomes `null`, inextensible or unshearable, with no finding (`prepareClothProperties.ts:178`), and an omitted `damping` is left out untold. Repair: tell each omission, or correct the promise.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The tests give no invalid `bulkDensity` (`prepareClothProperties.ts:89-96`), no invalid `bendingLength` (`:129-137`) and no invalid gravity beside a bending length (`:150-158`). Repair: verify those findings. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
