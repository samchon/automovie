# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.circularSecondMoment

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/circularSecondMoment.ts:10-14` reads one radius.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`circularSecondMoment.ts:1-11` gives `π r⁴ / 4` and cites Beer, Johnston, DeWolf & Mazurek, Mechanics of Materials, 7th ed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of one number.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`circularSecondMoment.ts:11` returns 0 for a radius that is not positive and finite, with no finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsBeamMechanics.test.ts` rescales lengths, but the refused input has no finding to verify. Repair: add both. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.hingeStiffness

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/taperedBeamHingeStiffness.ts:21-38` reads a length, two radii and a Young's modulus. No kind of beam is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Tapered round cantilever tip stiffness, Habel, Kusternig and Wimmer 2009, eq. 16 (`taperedBeamHingeStiffness.ts:17-19`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`taperedBeamHingeStiffness.ts:25-35` returns 0 for any refused input with no finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The refused inputs have no verified outcome. Repair: add the finding and its case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.criticalDamping

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/criticalHingeDamping.ts:10-23` reads a stiffness, an inertia and a ratio.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`criticalHingeDamping.ts:3-12` gives `2 ζ sqrt(k J)` and cites Rao, Mechanical Vibrations, 6th ed., Ch. 2.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`criticalHingeDamping.ts:14-22` returns 0, an undamped hinge, for refused input with no finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The refused inputs have no verified outcome. Repair: add the finding and its case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.subtreeTurningInertia

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/subtreeTurningInertia.ts` walks the joint tree that the caller declares and reads link masses. No body or part is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`subtreeTurningInertia.ts:21-33` cites Goldstein, Poole & Safko, Classical Mechanics, 3rd ed., Ch. 5 for inertia tensor projection and the parallel-axis theorem.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. The maps are built per call, and the sum over carried links depends on their order only by rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`subtreeTurningInertia.ts:90-134` now validates every carried link's mass, centre, moments, and products for finiteness and non-negativity and returns `null` on invalid entries, but the direct scalar `number | null` signature cannot emit a structured finding itself (covered with a `"range"` finding in `beamHinge`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No case states a non-finite mass or a negative one and verifies the outcome. Repair: add them with findings. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/prepareBeamHinge.ts` reads the declared rig, a link and beam values from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

All three formulas cite their standard works: `circularSecondMoment.ts:1-11` (Beer et al.), `taperedBeamHingeStiffness.ts:17-19` (Habel et al. 2009, eq. 16), `subtreeTurningInertia.ts:21-33` (Goldstein et al.), and `criticalHingeDamping.ts:3-12` (Rao).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Equal inputs give equal answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`subtreeTurningInertia.ts:90-134` rejects non-finite or negative carried mass/inertia as `null`, and `prepareBeamHinge.ts:65-86` distinguishes missing carried mass (`"missing"` warning) from non-finite/negative carried mass (`"range"` error), leaving `inertia` and `damping` as `null` rather than passing `0`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsBeamMechanics.test.ts` covers dimensional rescaling, rotated inertia projection, missing carried mass warnings, and `NaN`/negative carried mass `"range"` errors on `beamHinge`, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
