# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.combine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `combine` to `src/internal/link-inertia/combineLinkMass.ts:23-52`, with the geometry package's inertia tensor. Inputs are part masses, centres, principal inertias and rotations from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`combineLinkMass.ts:15-21` names the parallel-axis theorem, but the work cited is the MuJoCo repository as a whole, with no section or file. Repair: cite the theorem from a textbook or the MuJoCo function that is followed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. The result is sums over parts, so their order changes it only by rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`combineLinkMass.ts:28-37` checks no input: a negative or `NaN` part mass goes into the sum, and parts that total zero mass return zero centre and zero inertia, which drops the stated inertias. Nothing is told. Repair: return findings for non-finite or negative values and for inertia that is dropped.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLinkInertia.test.ts:110-167` rescales mass and length units. Every rotation in it is about z, and the documented case of parts with zero total mass (`combineLinkMass.ts:35-37`) is not tested; only an empty list is. Repair: add rotations about x and y and the zero-mass case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
