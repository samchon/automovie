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

`clothFlexuralRigidity.ts` requires positive areal density and gravity, then admits a nonnegative bending length. A zero length gives zero rigidity. Each invalid measurement gives a `range` error and leaves the rigidity unknown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsClothProperties.test.ts` varies density, gravity and bending length, verifies that rigidity scales as mass times length squared over time squared, and checks three ordered errors separately from the limp limit.

- satisfied: true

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

`clothBendingLength.ts` evaluates the inverse law only with positive density and gravity and nonnegative rigidity. It distinguishes zero rigidity, which gives zero length, from invalid measurements, which give null length and `range` findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsClothProperties.test.ts` recovers the cantilever length at two gravitational accelerations and after a unit change. It checks that invalid density, gravity and rigidity each produce their own finding.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/services/AutoMoviePhysicsClothProperties.ts` and `src/internal/cloth-properties/prepareClothProperties.ts` define and return the generic flexible-sheet record `AutoMoviePhysicsClothProperties.ISheet` with no garment-module import or object-kind wording.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Peirce's law for bending and water density for an unstated thickness, stated at `src/internal/cloth-properties/prepareClothProperties.ts:86-99` with findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Each value is resolved by itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`AutoMoviePhysicsClothProperties.ts:160-165` documents that `missing` findings cover omitted thickness/bending inputs while optional `warp`/`weft`/`shear` default to `null` and optional `damping` is omitted; `prepareClothProperties.ts` reports `range` errors for all out-of-range explicit inputs including `bulkDensity`, `bendingLength`, and `gravity`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClothProperties.test.ts` covers Peirce's law rescaling, omitted optional defaults and `range` findings for invalid bulk density, bending length and gravity.

- satisfied: true
