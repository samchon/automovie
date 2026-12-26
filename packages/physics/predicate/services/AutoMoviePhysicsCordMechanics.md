# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.catenaryCurvature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/catenaryCurvatureBound.ts` reads two anchor positions, the inextensible length and the caller's gravity direction. Only the component of the anchor separation across gravity sets the horizontal span.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Meriam and Kraige, *Engineering Mechanics, Statics*, 8th ed., Ch. 5, give the hanging cable relation. The first three terms of `sinh(u)/u` bound it from below for positive u, so the positive root of the truncated equation bounds u from above. `curvatureOf` divides twice this root by the span. The quotient scales as inverse length. The factors of four and two machine epsilons round the dimensionless slack and root outward. Above reciprocal machine epsilon the span ratio alone bounds the slack to working precision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

`catenaryCurvatureBound` uses the caller's vectors without mutating them. A fixed order of vector operations, deterministic Geometry norms and local finding arrays determine the answer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

A taut cord has zero curvature. A slack cord with zero horizontal span has an infinite folded bound. The closed form factors the excess length over the anchor distance before taking roots. A shorter cord gives a `conflict`. Unusable gravity, length, distance or curvature gives a `range` error. With either error there is no bound and the result carries null. Missing gravity warns of the assumed vertical Y axis, even on failure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `src/services/AutoMoviePhysicsCordMechanics.test.ts`, “distinguishes missing gravity” checks warnings, conflicts, invalid directions and lengths, taut and folded limits. “bounds catenary vertex curvature” rotates the anchors and gravity. “keeps directions” checks the smallest and largest finite positive gravity components, extreme slack and unrepresentable distance or curvature. “matches exact circular-arc sagitta” rescales spans from 1e-200 to 1e200 m.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingLength

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/elastogravitationalLength.ts` takes the caller's bending rigidity, linear mass density and gravitational acceleration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Audoly and Pomeau, *Elasticity and Geometry* (2010), give the elastogravitational length. Dividing rigidity by weight per length gives a volume, so the cube root scales as length alone. The smallest normal binary64 value is a representation boundary in each intermediate's units.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The only power operation is Geometry's deterministic `pow`. Each call to `measureProperty` checks the inputs in argument order with a fresh list of errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Zero rigidity gives zero length. A negative rigidity, nonpositive density or gravity or any nonfinite measurement gives a `range` finding per fault and no length. The ordinary case takes one cube root. If weight or volume would lose range or precision, the calculation takes cube roots of the individual factors first.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `AutoMoviePhysicsCordMechanics.test.ts`, “computes Euler-Bernoulli elastogravitational length” rescales length, mass and time independently. “reports independent property errors” checks three simultaneous faults, a limp cord and extreme units in both directions. “keeps directions” checks the cubic relation when weight per length would be subnormal.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForBending

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/cordPieceLengthForBending.ts` reads the caller's bending inputs, whole length and optional counts. It does not inspect a model or a motion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The bending scale comes from Audoly and Pomeau, *Elasticity and Geometry* (2010). Two pieces per bending length put one point inside it. The default cap of 32 equal arcs over a quarter circle gives a sagitta of `R (1 − cos(π/128))`, less than 0.0002 of the quarter-circle length. Both counts are dimensionless sampling conventions. The larger of the two proposed lengths scales with the length unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The two counts are immutable constants. Each call gathers its own warnings in sampling density then cap order and combines the bending errors before the length and count errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

The cap limits subdivision by bending alone. The compiler takes the shorter of this piece and the one a stated deviation needs. Each omitted count produces a `missing` warning. A bending error, nonpositive or nonfinite length or count, or unrepresentable piece gives errors and null. Zero stiffness selects the whole length divided by the cap. When that lower bound rounds to zero, any representable positive bending piece meets it. Only the final maximum must be positive.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `AutoMoviePhysicsCordMechanics.test.ts`, “reports each default count” checks one and two defaults and explicit counts under length, mass and time rescaling. “reports independent property errors” checks all six faults together. “keeps directions” verifies that an unrepresentable piece retains both warnings. In the compiler, “has as many pieces” checks the requested deviation against the next coarser subdivision.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.chordError

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/chordDeviationError.ts` takes a maximum curvature and a chord length from its caller. They determine the entire circular comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Coxeter, *Introduction to Geometry*, 2nd ed., gives the circular sagitta. For half-chord h and curvature κ the rationalized form is `h (h κ) / (1 + √(1 − (h κ)²))`. The product h κ is dimensionless. At the semicircle threshold of one, the sagitta equals h. Both branches scale as length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The half-chord and product are local scalars. The square root and the ordered input checks in `measureProperty` use no state from earlier calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

A straight segment or zero length gives zero deviation. A folded span, including infinite curvature, uses half the piece. Invalid curvature, an invalid length or a positive sagitta lost to underflow gives a `range` error and null. Rationalization avoids subtracting two nearly equal radii.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `AutoMoviePhysicsCordMechanics.test.ts`, “matches exact circular-arc sagitta” checks a semicircle, a shorter chord, and rescaling. “bounds catenary vertex curvature” checks quadratic convergence. “handles taut” covers folding and zero length. “reports independent property errors” checks negative and nonfinite inputs together. “keeps directions” distinguishes underflow from a straight segment.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForDeviation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/chordPieceForDeviation.ts` reads only the caller's curvature and permitted sagitta.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Inverting the circular sagitta from Coxeter, *Introduction to Geometry*, 2nd ed., gives `2 √(δ (2 − δ κ) / κ)`. At the dimensionless semicircle threshold δ κ = 1 this equals twice the deviation. Both forms scale as length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The straight, folded and circular cases branch on the supplied measurements. The implementation evaluates the same scalar expressions and collects fresh errors in curvature then deviation order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Positive finite deviation on a straight segment gives an unbounded length. A fold gives twice the deviation. Splitting the roots in the circular case avoids forming an extreme quotient. Invalid curvature, nonpositive or nonfinite deviation or an unrepresentable finite chord produces a `range` finding and null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `AutoMoviePhysicsCordMechanics.test.ts`, “matches exact circular-arc sagitta” inverts the circle, checks the true sagitta, changes length units and probes 1e200 and 1e-200 deviations. “handles taut” round-trips ordinary and folded cases and checks the straight limit. “reports independent property errors” checks joint errors, a negative deviation on a straight span and overflow on a fold.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.equivalentCircularRadius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The two measurements in `src/internal/cord-mechanics/rectangularEquivalentRadius.ts` are the caller's section width and thickness.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The area identity `π r² = width × thickness` defines the radius. The constant π is dimensionless and the radius scales linearly with length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The square roots and their product depend on the two dimensions alone. Each call reports errors in width then thickness order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Taking a square root of each dimension before multiplying keeps the intermediate in range. A nonpositive or nonfinite dimension gives a `range` error and null because no positive section area is defined.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `AutoMoviePhysicsCordMechanics.test.ts`, “computes area-equivalent circular radius” checks area preservation for a thin section and a length-unit change. “reports independent property errors” checks square sections at 1e200 and 1e-200, zero width and jointly invalid dimensions.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingFromMoments

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/bendingFromMoments.ts` reads the measured rigidity and a ratio of principal second moments of area. The caller supplies both. No particular section shape is assumed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Beer, Johnston, DeWolf and Mazurek, *Mechanics of Materials*, 7th ed., give the Euler-Bernoulli rigidity EI. A homogeneous section has the same modulus on both axes. The moment ratio is dimensionless, so the result scales as mass times length cubed divided by time squared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A single multiplication follows ordered checks of rigidity then moment ratio. All findings belong to the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Zero rigidity stays zero. Negative rigidity, a nonpositive moment ratio, nonfinite measurements or a product outside representable positive values gives `range` errors and null. The compiler keeps the round section and reports the loss of directional bending at the original declaration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

“transfers rigidity between axes” in `AutoMoviePhysicsCordMechanics.test.ts` changes length, mass and time units, applies three ratios and their reciprocals, and checks zero, invalid measurements and products beyond either range limit. “locates excessive in-plane stiffness” in the compiler's `partCords.test.ts` checks the error location and retained area through the rig reader.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/rectangularInPlaneBending.ts` uses a measured bending rigidity, width and thickness from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Beer, Johnston, DeWolf and Mazurek, *Mechanics of Materials*, 7th ed., give the rectangular moments of area. Their ratio is the squared width-to-thickness ratio. For homogeneous matter the rigidity changes by this dimensionless factor, retaining dimensions of mass times length cubed divided by time squared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The aspect ratio and optional rescaled square root are local values. `measureProperty` checks rigidity, width and thickness in a fixed order without retaining any result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

With valid dimensions, a limp section stays limp. If the aspect ratio overflows, scaling the square root of rigidity first can still recover a finite answer. Invalid dimensions or rigidity and unrepresentable positive results give `range` errors and null. No substituted dimensions enter the calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `AutoMoviePhysicsCordMechanics.test.ts`, “computes area-equivalent circular radius” compares the result to the ratio of the two area moments and rescales length, mass and time. “reports independent property errors” checks zero rigidity, invalid measurements and overflow. “keeps directions” checks a recoverable extreme aspect ratio and an unrepresentable positive rigidity.

- satisfied: true
