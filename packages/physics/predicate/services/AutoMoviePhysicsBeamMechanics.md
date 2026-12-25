# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.circularSecondMoment

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/circularSecondMoment.ts:10-14` reads one radius.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`circularSecondMoment.ts:1-9` gives `π r⁴ / 4` but cites no work. Repair: cite beam theory.

- satisfied: false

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

`criticalHingeDamping.ts:3-9` gives `2 ζ sqrt(k J)` but cites no work. Repair: cite the damped oscillator.

- satisfied: false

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

`subtreeTurningInertia.ts:21-30` names the parallel-axis theorem but no work. Repair: cite it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. The maps are built per call, and the sum over carried links depends on their order only by rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`subtreeTurningInertia.ts:87` returns `null` only for a `null` mass. A `NaN` or negative mass or tensor is summed at `:100-105` and returned as an inertia, with no finding. Repair: check every mass property and tell what is refused.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No case states a non-finite mass or a negative one and verifies the outcome. Repair: add them with findings. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/prepareBeamHinge.ts` reads the declared rig, a link and beam values from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The path uses `π r⁴ / 4` and `2 ζ sqrt(k J)` without a cited work (`circularSecondMoment.ts:1-9`, `criticalHingeDamping.ts:3-9`); only the stiffness is cited. Repair: cite both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Equal inputs give equal answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

A `NaN` link mass gives a `NaN` inertia (`subtreeTurningInertia.ts:100-105`), then `criticalHingeDamping.ts:14-22` returns damping 0 and `prepareBeamHinge.ts:76-86` passes it on. A missing mass is told, but a broken one is not. Repair: refuse non-finite mass with a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No case with a broken mass, so the silent zero damping above is untested. Repair: add it. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
