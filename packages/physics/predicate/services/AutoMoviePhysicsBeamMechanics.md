# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.circularSecondMoment

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/measureCircularSection.ts` takes only the section radius in metres.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`circularSecondMoment.ts:1-11` gives `π r⁴ / 4` and cites Beer, Johnston, DeWolf & Mazurek, Mechanics of Materials, 7th ed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of one number.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`measureCircularSection.ts` checks the radius before evaluating the moment. An invalid radius or an unrepresentable fourth power leaves no usable moment, so `measureProperty.ts` returns null with a `range` error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsBeamMechanics.test.ts` integrates sections of a taper, checks fourth-power scaling, and distinguishes a representable moment at radius `1e77` from overflow at `1e100`. Invalid radii must give a `range` error.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.hingeStiffness

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`taperedBeamHingeStiffness.ts` reads a length, two radii and Young's modulus.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`taperedBeamHingeStiffness.ts` matches the tip deflection of a tapered round cantilever using Habel, Kusternig and Wimmer (2009), equation 16. Rotational stiffness scales as mass times length squared over time squared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`taperedBeamHingeStiffness.ts` reports each invalid length, base radius, tip radius and modulus in that order. The section calculation runs only when all four are positive. Invalid inputs or overflow give a `range` error and null stiffness.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsBeamMechanics.test.ts` compares the hinge with integrated tip deflection, rescales length, mass and time, and checks all four errors on a beam with invalid dimensions and modulus.

- satisfied: true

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

`criticalHingeDamping.ts` accepts a zero damping ratio with positive stiffness and inertia. Invalid measurements give ordered `range` errors and null damping. Separate square roots avoid overflow in the stiffness-inertia product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsBeamMechanics.test.ts` checks damping across mass, length and time scales, including stiffness and inertia of `1e200` and `1e-200`. It distinguishes an undamped hinge from three independently invalid parameters.

- satisfied: true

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

`subtreeTurningInertia.ts` visits each reachable link once. Missing mass records produce `missing` warnings. Invalid axes, mass properties or projected contributions produce `range` errors. Either leaves the total unknown, and an absent mass cannot hide another link's error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`AutoMoviePhysicsBeamMechanics.test.ts` varies joint order, cycles, rotated tensors, off-axis masses and coordinate axes. Its two-link case scales the inertia by mass times length squared and checks a missing mass alongside a negative one.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/beam-mechanics/prepareBeamHinge.ts` reads the declared rig, a link and beam values from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`prepareBeamHinge.ts` combines the circular section moment of Beer et al., the tapered spring of Habel et al., the parallel-axis theorem of Goldstein et al. and the damping law of Rao described above.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Equal inputs give equal answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareBeamHinge.ts` takes the findings from the stiffness and inertia calculations independently. Unknown inertia leaves damping null. Unavailable stiffness gives the aggregate hinge zero stiffness with its errors and no damping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsBeamMechanics.test.ts` checks damping against the inertia of three carried masses, a missing mass warning, invalid carried mass errors and six simultaneous errors in a hinge specification.

- satisfied: true
