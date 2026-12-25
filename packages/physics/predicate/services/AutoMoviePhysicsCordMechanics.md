# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.catenaryCurvature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `src/internal/cord-mechanics/catenaryCurvatureBound.ts:22-68`. Inputs are two anchor points, a length and an optional gravity vector.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`catenaryCurvatureBound.ts:9-23` derives the bound from the series of `sinh(u)/u` and cites Meriam & Kraige, Engineering Mechanics: Statics, Ch. 5.

- satisfied: true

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

`cordPieceLengthForBending.ts:4-17` derives dimensionless `DEFAULT_PIECES_PER_BEND = 2` from Nyquist piecewise-linear sampling of the Audoly & Pomeau (2010) elastogravitational length (`Δs <= l_eg / 2`) and `DEFAULT_MAX_PIECES = 32` as a dimensionless segment cap bounding quarter-turn circular-arc sagitta below `2e-4 L` (`<= 0.0048 R` over a full circle). Both counts are invariant under length, mass, and time rescaling.

- satisfied: true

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

`chordDeviationError.ts:3-25` computes the exact circular-arc sagitta `R − sqrt(R² − (p/2)²)` without subtractive cancellation as `(h² κ) / (1 + sqrt(1 − (h κ)²))` with folded-corner bound `p / 2` for `h κ >= 1`, citing Coxeter, Introduction to Geometry, 2nd ed., 1969.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of two numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

The exact circular-arc sagitta bound is fixed in `chordDeviationError.ts:15-29` so no chord passes a deviation budget that it misses. However, the public scalar `number` return signature still returns `0` for `NaN` or negative input without a finding (changing the return type requires updating cross-package callers).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsCordMechanics.test.ts` compares `chordError` against exact circular-arc sagitta at large `p κ` (`p=1, R=0.5 -> 0.5`; `p=0.8, R=0.5 -> 0.2`) and under length rescaling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`). Lack of findings on the scalar signature is recorded under integrity.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForDeviation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/cord-mechanics/chordPieceForDeviation.ts:10-17` reads a curvature and an allowed deviation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`chordPieceForDeviation.ts:3-28` computes the exact inverse chord length `2 sqrt(δ (2 R − δ)) = 2 sqrt(δ (2 − δ κ) / κ)` for `δ κ < 1` and `2 δ` for `δ κ >= 1`, citing Coxeter, Introduction to Geometry, 2nd ed., 1969.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of two numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

The exact chord inverse is fixed in `chordPieceForDeviation.ts:14-28` so the returned chord never exceeds the requested sagitta budget. However, the public scalar `number` return signature still returns `0` for refused input without a finding (changing the return type requires updating cross-package callers).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsCordMechanics.test.ts` checks `pieceLengthForDeviation` against the true circle sagitta `R - sqrt(R² - (p/2)²)` at `δ = 0.25 R`, under length rescaling, and at extreme scales (`1e200`/`1e-201` and `1e-200`/`1e-200`), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`). Lack of findings on the scalar signature is recorded under integrity.

- satisfied: true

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

`rectangularInPlaneBending.ts:3-15` gives the ratio `(w/t)²` of rectangular second moments of area with its uniform-section assumption and cites Beer, Johnston, DeWolf & Mazurek, Mechanics of Materials, 7th ed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`rectangularInPlaneBending.ts:17-25` returns 0 for refused input without a finding. Repair: return a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The refused inputs have no verified outcome. Repair: add the finding and its case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
