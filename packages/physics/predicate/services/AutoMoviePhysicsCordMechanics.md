# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.catenaryCurvature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `src/internal/cord-mechanics/catenaryCurvatureBound.ts:22-68`. Inputs are two anchor points, a length and an optional gravity vector.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`catenaryCurvatureBound.ts:9-21` derives the bound from the series of `sinh(u)/u` but cites no work on the catenary. Repair: cite one.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`catenaryCurvatureBound.ts:26` returns 0 for a length that is not above 0, and `:39-41` silently takes world y as vertical when the stated gravity is zero or not finite. A taut or too short cord (`:62-66`) returns 0 without saying that it cannot span. Repair: return findings for each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsCordMechanics.test.ts` and the compiler's `modelCords.test.ts` rescale lengths, but no case checks the refused inputs above, and no finding exists to check. Repair: add findings and test them. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingLength

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/elastogravitationalLength.ts:17-31` reads a bending rigidity, a mass per length and a gravity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The elastogravitational length `(B / (λ g))^(1/3)`, Audoly and Pomeau, Elasticity and Geometry, 2010 (`elastogravitationalLength.ts:13-15`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function, using the package's deterministic `pow`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`elastogravitationalLength.ts:21-29` returns 0 for any input that is not positive and finite, with no finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The refused inputs have no verified outcome, since no finding exists. Repair: add the finding and its case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForBending

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/cordPieceLengthForBending.ts:16` reads the bending inputs, the whole length and two optional counts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The defaults of 2 pieces per bending length and at most 32 pieces (`cordPieceLengthForBending.ts:4-5`) have no origin or work. Repair: derive them from an error bound or cite one.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`cordPieceLengthForBending.ts:19` returns 0 for a bad whole length, `:23-30` drops a bad count to 0, and the default counts decide the answer without a finding. Repair: tell the assumed counts and refused values.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No case verifies the refused values or the two defaults as assumptions. Repair: add them with the findings. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.chordError

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/chordDeviationError.ts:11-17` reads a curvature and a piece length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`chordDeviationError.ts:3-10` states no work, and the bound is wrong for its documented input. It calls `piece` a chord length, but `p² κ / 8` is below the true sagitta of a chord: with `p = 1` on radius 0.5 the sagitta is 0.5 and `:16` returns 0.25. It holds only when `piece` is the arc length. Repair: return `R − sqrt(R² − (p/2)²)` for a chord, or document `piece` as arc length, and cite the sagitta formula.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of two numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

As documented, `chordDeviationError.ts:16` reports an error that is too small, so a cord passes a deviation budget that it misses. `:15` also returns 0 for `NaN` or negative input without a finding. Repair: fix the bound and tell refused input.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No case compares the bound with the sagitta of an actual chord. Repair: add one on a circle at large `p κ`. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForDeviation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/chordPieceForDeviation.ts:10-17` reads a curvature and an allowed deviation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`chordPieceForDeviation.ts:3-9` cites no work. `:16` returns `sqrt(8 δ / κ)`, which as a chord length misses the budget: at `δ = 0.25 R` the sagitta is 0.293 R, 17 % over. Repair: return `2 sqrt(δ (2 R − δ))`, or document the result as an arc length.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of two numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

As a chord length the answer allows more deviation than the caller asked for (`chordPieceForDeviation.ts:16`), and `:14` returns 0 for refused input without a finding. Repair: fix the inverse and tell refused input.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The case in `src/services/AutoMoviePhysicsCordMechanics.test.ts` checks the inverse against the same approximation, so it cannot see the error. Repair: check the sagitta of the returned chord on a circle. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.equivalentCircularRadius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/rectangularEquivalentRadius.ts:10-21` reads a width and a thickness.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Pure conversion with a stated invariant: the circle of radius `sqrt(w t / π)` has the area of the rectangle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of two numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`rectangularEquivalentRadius.ts:13-19` returns 0 for refused input without a finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The refused inputs have no verified outcome. Repair: add the finding and its case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/rectangularInPlaneBending.ts:13-28` reads a rigidity, a width and a thickness.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`rectangularInPlaneBending.ts:3-12` gives the ratio `(w/t)²` of second moments of a rectangle and its assumption of a uniform section, but no work. Repair: cite beam theory.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`rectangularInPlaneBending.ts:17-25` returns 0 for refused input without a finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The refused inputs have no verified outcome. Repair: add the finding and its case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
