# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.flexuralRigidity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cloth-properties/clothFlexuralRigidity.ts` reads the caller's areal density, gravity and bending length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Peirce's cantilever law (Journal of the Textile Institute 21, 1930, T377) multiplies areal weight by the cube of the bending length. Rigidity scales as mass times length squared over time squared. Dividing the binary64 normal exponent span of 1022 in each direction among the five factors bounds the direct calculation in any units.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The three measurements determine the result. Extreme exponents use the public Geometry operations to multiply exact binary significands and round the product once, with ties to even.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`clothFlexuralRigidity.ts` takes the direct product within the normal bounds. Only zero length gives zero rigidity. Each invalid measurement gives a `range` error. A positive product rounded to zero or infinity also gives a `range` error and leaves the rigidity unknown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsClothProperties.test.ts` varies density, gravity and bending length, checks rescaling and three ordered errors, and distinguishes a limp sheet from underflow. “preserves rigidity” checks both the direct service and sheet preparation when the weight overflows, vanishes or rounds to a subnormal value.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.bendingLength

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cloth-properties/clothBendingLength.ts` reads the caller's areal density, gravity and rigidity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

In Peirce's cantilever law (Journal of the Textile Institute 21, 1930, T377), rigidity divided by areal weight has units of volume. Its cube root scales as length. Dividing the binary64 normal exponent span of 1022 in each direction among the three measurements bounds the direct calculation in any units.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Geometry's deterministic `pow` takes the cube root. Extreme exponents use a scaled dyadic quotient and restore the removed power of two. At the largest binary64 exponent, 1023, the exact cubed midpoints at half a spacing (2^970) on either side of the largest finite length decide whether it rounds there or overflows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`clothBendingLength.ts` uses one direct quotient for ordinary inputs. Only zero rigidity gives zero length. Each invalid measurement gives a `range` error. An unrepresentable length also gives a `range` error and leaves the length unknown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsClothProperties.test.ts` recovers the cantilever length at two gravitational accelerations and after a unit change. It checks independent measurement errors, a subnormal length and two adjacent rigidities on opposite sides of the length overflow boundary.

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
