# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.combine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `combine` to `src/internal/link-inertia/combineLinkMass.ts:23-52`, with the geometry package's inertia tensor. Inputs are part masses, centres, principal inertias and rotations from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`combineLinkMass.ts:15-22` cites Goldstein, Poole & Safko, Classical Mechanics, 3rd ed., Ch. 5 for composite centre of mass, tensor frame rotation, and the parallel-axis theorem.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. The result is sums over parts, so their order changes it only by rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`combineLinkMass.ts:28-37` checks no input: a negative or `NaN` part mass goes into the sum, and parts that total zero mass return zero centre and zero inertia, which drops the stated inertias. Nothing is told. Repair: return findings for non-finite or negative values and for inertia that is dropped.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLinkInertia.test.ts` covers mass/length rescaling, rotations about X, Y, and Z axes using `AutoMovieGeometryMath`, and non-empty zero-mass part lists, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`). Lack of findings on the bare mass signature is recorded under integrity.

- satisfied: true
