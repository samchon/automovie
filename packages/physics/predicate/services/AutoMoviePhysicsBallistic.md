# src/services/AutoMoviePhysicsBallistic.ts#AutoMoviePhysicsBallistic.landingTime

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`landingTime` forwards `y`, `speed`, `floor` and `gravity` directly to `src/internal/free-flight/ballisticLanding.ts#ballisticLanding`, returning the descending parabolic crossing time above `floor` under constant nonnegative downward `gravity`.

Physics owns explicit non-animation ballistic root evaluation for effect particles. All inputs are caller-supplied scalars with no subject-specific branches and no animation interaction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Evaluates one closed-form scalar quadratic formula with zero heap allocations and early returns for starts below the floor or zero gravity.
- Animation separation: Reviewed and applied. Pure scalar algebraic root with zero dynamics simulation starts, pose overrides or mutations.
- Relative-frame coupling: Reviewed and inapplicable. Single scalar trajectory root.
- Clearance pruning: Reviewed and inapplicable. No spatial pair queries.
- Continuous clearance: Reviewed and inapplicable. Analytic point-plane crossing time.
- Geometric refinement: Reviewed and inapplicable. Closed-form conjugate quadratic formula without iteration.
- Approximation: Reviewed and applied. Uses the conjugate root on descent to prevent catastrophic cancellation and rescales overflowing discriminants by `Math.max(Math.abs(speed), Math.sqrt(gravity) * Math.sqrt(height))`.
- Total cost: Reviewed and applied. O(1) floating-point operations and zero heap allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct O(1) scalar evaluation requires no preparation or state retention; changed arguments are reflected immediately.

- satisfied: true

# src/services/AutoMoviePhysicsBallistic.ts#AutoMoviePhysicsBallistic.landingRange

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`landingRange` forwards the height and vertical-speed bounds, `floor` and `gravity` to `src/internal/free-flight/ballisticRange.ts#ballisticRange`, calling `ballisticLanding` at the lower and upper extremes.

Physics owns bounding ballistic landing intervals for effect particle culling. All bounds are caller-supplied with no subject-specific branches or animation mutation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Evaluates `ballisticLanding` once when `minY === maxY && minSpeed === maxSpeed` and twice otherwise, with zero intermediate arrays.
- Animation separation: Reviewed and applied. Pure scalar interval bound with zero simulation execution or mutation.
- Relative-frame coupling: Reviewed and inapplicable. Single scalar interval bound.
- Clearance pruning: Reviewed and inapplicable. No spatial broadphase or narrowphase queries.
- Continuous clearance: Reviewed and inapplicable. Analytic monotonicity bound on parabolic landing times.
- Geometric refinement: Reviewed and inapplicable. Closed-form endpoint evaluation.
- Approximation: Reviewed and applied. Exploits exact monotonicity of `ballisticLanding` in initial height and upward speed without sampling interior points.
- Total cost: Reviewed and applied. At most two O(1) calls to `ballisticLanding` instead of evaluating every particle in a range.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct O(1) endpoint evaluation retains no state or cache and reflects any input edit immediately.

- satisfied: true

# src/services/AutoMoviePhysicsBallistic.ts#AutoMoviePhysicsBallistic.step

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`step` forwards `initial`, `velocity`, `travel`, `gravity` and optional `settledFloor` to `src/internal/free-flight/stepBallistic.ts#stepBallistic`, evaluating closed-form constant-acceleration position and velocity at `travel`.

Physics owns explicit non-animation ballistic particle evaluation for effect samples. All arguments come from the caller with no subject-specific branches or animation mutation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. When `settledFloor` is supplied, skips reading `initial.y` and `velocity.y` and returns zero velocity directly.
- Animation separation: Reviewed and applied. Closed-form evaluation at an arbitrary travel time with zero time-stepping simulation and zero mutation of supplied vectors.
- Relative-frame coupling: Reviewed and inapplicable. Single particle state evaluation.
- Clearance pruning: Reviewed and inapplicable. No spatial pair queries.
- Continuous clearance: Reviewed and inapplicable. Single instant evaluation.
- Geometric refinement: Reviewed and inapplicable. Direct closed-form kinematic equations.
- Approximation: Reviewed and inapplicable. Exact quadratic position and linear velocity formulas.
- Total cost: Reviewed and applied. O(1) arithmetic operations producing one position and one velocity vector, supporting arbitrary seeks without frame-by-frame stepping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct O(1) closed-form evaluation supports arbitrary seek order without preparation, history buffers or global caches.

- satisfied: true
