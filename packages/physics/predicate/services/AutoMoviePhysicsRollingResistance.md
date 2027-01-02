# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.traction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`traction` forwards mass, inertia, radius, external force and external moment to `src/internal/rolling-resistance/rollingTraction.ts#rollingTraction`. It returns the tangential reaction needed for rolling without slip on a fixed plane, positive accelerating the centre; invalid values return range findings. Inputs are caller mechanics values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid props return findings before the solve; valid inputs are combined with one small linear formula based on the rolling constraint and inertia ratio.
- Animation separation: Reviewed and applied. Closed-form reaction calculation; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One rolling body on a fixed plane, no coupling group.
- Clearance pruning: Reviewed and inapplicable. No spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Instantaneous reaction only.
- Geometric refinement: Reviewed and inapplicable. No iterative solve; linear constraint elimination is direct.
- Approximation: Reviewed and applied. Dry rolling-without-slip law uses exact mass/inertia/radius ratios under binary64 rounding; invalid nonpositive radius/inertia/mass are refused rather than approximated, and the caller checks the reaction against friction/normal limits.
- Total cost: Reviewed and applied. Constant arithmetic and comparisons, no allocations beyond findings; mass and inertia read once per call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads arguments only and retains nothing; edit/undo returns fresh reaction/finding. No cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.leverArm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`leverArm` forwards rolling-resistance coefficient and radius to `src/internal/rolling-resistance/rollingLeverArm.ts#rollingLeverArm`. It returns `coefficient * radius` (metres) for moment `M = leverArm * N`, with zero coefficient valid and invalid measurements refused. Inputs are caller values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Nonnegative coefficient and positive radius yield one multiplication; invalid values return findings before evaluation; zero coefficient returns zero.
- Animation separation: Reviewed and applied. Static resistance lever only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No spatial pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static value.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and inapplicable. Direct product with binary64 rounding; no interpolation/fit, overflow/underflow checked as range finding.
- Total cost: Reviewed and applied. One multiplication and comparisons, no allocation beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless; no cache or retained input.

- satisfied: true
