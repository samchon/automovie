# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.leverArm

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `leverArm` to `src/internal/rolling-resistance/rollingLeverArm.ts:10-22`. Its inputs are a dimensionless coefficient and a radius in metres, both from the caller. No action, body or kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`rollingLeverArm.ts:3-13` names the rolling-resistance contact-patch lever arm `a = C_rr * R` and cites Beer, Johnston, Mazurek, Cornwell & Self, Vector Mechanics for Engineers: Statics, 11th ed., Ch. 8.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure product of two arguments. There is no module state and no order of parts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`rollingLeverArm.ts:14-20` returns 0 for a negative, `NaN` or infinite coefficient or radius. The doc says so, but the caller gets no finding and cannot tell bad input from no resistance. Repair: return the value with a `range` finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsRollingResistance.test.ts` now covers unrelated coefficients and radii across orders of magnitude and length-unit rescaling, but refused inputs still have no finding to verify and CI has not run on the current head. Repair: add findings and run CI.

- satisfied: false
