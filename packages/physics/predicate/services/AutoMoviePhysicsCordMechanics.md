# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.fitLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare the fitted rest length at either limit and inside the allowed range, including emitted range findings at the caller.

Requested result: fitted cord lengths (`short`, `left`, `free`, `whole`) between two holds while preserving both free ends, owned by Physics (`AutoMoviePhysicsCordMechanics.fitLength` delegating to `src/internal/cord-mechanics/fitCordLength.ts`).

Each field is traced directly to `props` (`length`, `before`, `after`, `apart`, `stretchable`) with no subject-specific branches, no static geometry queries, and no motion compilation. The operation serves any cord with two holds and free ends across unrelated callers, using the shared relative rounding allowance `1e-9` for transformed anchor separation and throwing `RangeError` on negative, non-finite, or overflowing lengths (`fitCordLength.test.ts` `2/2` and `AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Guards negative and non-finite inputs up front before computing `left = length - before - after`, one boolean comparison `short`, and two conditional lengths with zero skipped-path work and O(1) operations (`fitCordLength.test.ts` `2/2` passed).
- Physical response: Reviewed and inapplicable. Pure algebraic length-fitting rule with zero simulation starts and no unknown velocities or forces.
- Coupling: Reviewed and inapplicable. Operates on a single cord span with no coupled bodies or reaction paths.
- Collision pruning: Reviewed and inapplicable. No solids, broadphase, narrowphase, or winding tests exist.
- Continuous clearance: Reviewed and inapplicable. Evaluates one static rest separation rather than a swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form comparison with zero solver rounds and no contact constraints.
- Approximation: Reviewed and applied. Uses exact subtraction and one dimensionless `1e-9` relative tolerance (`ROUNDING`) on `apart` when `!stretchable` to absorb anchor-transform rounding, refusing negative, non-finite, and overflowing inputs (`whole >= Infinity`) with `RangeError` (`fitCordLength.test.ts` `2/2` passed).
- Total cost: Reviewed and applied. Whole request performs O(1) scalar range checks plus at most four floating-point arithmetic operations and allocates one four-field result object, matching the O(1) lower bound (`fitCordLength.test.ts` `2/2` and `AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `fitCordLength` is O(1) arithmetic with no reusable hierarchy, table, or invariant coefficients to prepare before reads.

No duplicate calculations occur across helpers or fallbacks, and no global cache exists. `AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` for `fitLength` against fresh `structuredClone(input)` and initial state.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare density and the mass recovered from it after changing the cord length, including the extreme-scale path.

Requested result: linear mass density `(mass + spread) / length` in kg/m for a cord with positive rest length, owned by Physics (`AutoMoviePhysicsCordMechanics.density` in `src/services/AutoMoviePhysicsCordMechanics.ts`).

The expression reads only `mass`, `spread`, and `length` to serve any cord or strand caller without subject-specific branches, static geometry queries, or motion scheduling, refusing negative or non-finite masses, non-positive or non-finite `length`, and overflowing quotients with `RangeError` (`fitCordLength.test.ts` `2/2` and `AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Guards invalid ranges up front and performs one addition and one division for the requested scalar with zero unused calculations (`fitCordLength.test.ts` `2/2` passed).
- Physical response: Reviewed and inapplicable. Closed-form physical property ratio with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single scalar property on one cord with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs, broadphase, narrowphase, or winding tests exist.
- Continuous clearance: Reviewed and inapplicable. No motion interval or surface clearance is checked.
- Contact and convergence: Reviewed and inapplicable. No iterative solver rounds or contact conditions exist.
- Approximation: Reviewed and inapplicable. Exact arithmetic formula `(mass + spread) / length` with no fit or interpolation, refusing negative/non-finite masses, non-positive/non-finite length, and overflowing quotients with `RangeError` (`fitCordLength.test.ts` `2/2` passed).
- Total cost: Reviewed and applied. Whole request executes O(1) scalar range guards plus two floating-point operations with zero heap allocations, meeting the O(1) bound (`fitCordLength.test.ts` `2/2` and `AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because two scalar operations require no preparation, cache, or hierarchy.

No duplicate calculation or global cache exists, and `AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` for `density` against fresh `structuredClone(input)`.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.divide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Verify that the pieces cover the original length and preserve boundary ownership. Count created pieces and returned storage with the same spatial tolerance.

Requested result: per-span segment counts and distinct particle count (`IDivision`) for a `"line"`, `"open"`, or `"closed"` cord before allocating particles, owned by Physics (`AutoMoviePhysicsCordMechanics.divide` delegating to `src/internal/cord-mechanics/divideCord.ts`).

All outputs derive directly from `type`, `lengths`, `bending`, and `limit` with no subject-specific rules, geometry queries, or kinematics scheduling. Separating particle counting from particle expansion lets callers reject excessive particle counts before allocating particle arrays, and `divideCord.ts` guards `lengths.length === 0 || !(piece > 0)` plus negative or non-finite span lengths with `RangeError` (`divideCord.test.ts` `3/3` and `AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Guards empty spans and invalid `piece` up front, then visits each span once (`O(S)` for `S = lengths.length`) without allocating particle buffers (`divideCord.test.ts` `3/3` passed).
- Physical response: Reviewed and inapplicable. Discretization count rule before any solver or simulation starts.
- Coupling: Reviewed and inapplicable. Computes segment counts for one cord independently of other bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial tests exist.
- Continuous clearance: Reviewed and inapplicable. No motion interval or clearance check is performed.
- Contact and convergence: Reviewed and inapplicable. Closed-form ceiling division per span with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact integer ceiling `Math.max(minimum, Math.ceil(span / piece))` with no curve fit, guarding `!(piece > 0)` (rejecting `NaN` and non-positive bounds) and negative/non-finite span lengths with `RangeError` (`divideCord.test.ts` `3/3` passed).
- Total cost: Reviewed and applied in `divideCord.ts` (`divideCord.test.ts` `3/3` and `AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed): single indexed O(S) pass accumulating `points` and populating `counts` with one array and one result object.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `divideCord` is a single O(S) discretization count invoked before particle allocation, with no reusable spatial hierarchy or invariant wave table.

No duplicate calculations or global caches exist, and `AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) plus `divideCord.test.ts` (`3/3`) passed verifying `restores span, division, density and each material result after edits` against fresh `structuredClone(input)`.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.catenaryCurvature

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare the curvature bound for near-vertical and horizontal spans and a change of gravity direction. Check the resulting subdivision against the original curve.

Requested result: upper bound on the vertex curvature (1/m) of a hanging inextensible catenary between `from` and `to` of length `length` under `gravity`, with findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.catenaryCurvature` delegating to `src/internal/cord-mechanics/catenaryCurvatureBound.ts`).

Every step traces directly to `from`, `to`, `length`, and optional `gravity`, reporting range/conflict/missing findings in input order and returning `0` when taut (`length === distance`) or `Infinity` when folded (`wide === 0`). No subject-specific branches, static geometry queries, or kinematics scheduling appear. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`, matching the CI engine suite).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Rejects invalid spans before normalizing gravity or computing `curvatureOf`, and returns immediately on taut (`length === distance`), folded (`wide === 0`), and `length === Infinity` spans without running `curvatureOf` (`AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed).
- Physical response: Reviewed and applied. Replaces an iterative transcendental solve of `sinh(u)/u = sqrt(L^2 - v^2)/w` with a conservative closed-form quartic-series upper bound (`u^4/120 + u^2/6 = s`), requiring zero simulation starts and zero root-finding iterations.
- Coupling: Reviewed and inapplicable. Single hanging span with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs, broadphase, narrowphase, or winding tests exist.
- Continuous clearance: Reviewed and inapplicable. Static catenary curvature bound with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Closed-form analytic bound with zero solver rounds.
- Approximation: Reviewed and applied. Uses the proved lower bound `1 + u^2/6 + u^4/120 <= sinh(u)/u` for `u >= 0`, outward-rounded by `(1 + 4 * Number.EPSILON)` on `slack` and `(1 + 2 * Number.EPSILON)` on final curvature, plus an overflow-safe split root when `ratio >= 1 / Number.EPSILON` so curvature never underestimates the exact vertex curvature across extreme scales (`1e-200` to `1e200` m, verified in `AutoMoviePhysicsCordMechanics.test.ts` `11/11`).
- Total cost: Reviewed and applied in `catenaryCurvatureBound.ts` (`12/12` passed): computes `dx/dy/dz`, normalized vertical, and cross-product norm with scalar arithmetic (zero intermediate vector allocations), allocates `errors`/`warnings` lazily only when findings occur, and short-circuits `length === Infinity` before `curvatureOf`, matching the O(1) bound.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `catenaryCurvatureBound` is an O(1) closed-form scalar bound with no reusable hierarchy or multi-query state.

No duplicate calculations or global caches exist, and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` against fresh `structuredClone(input)` and initial state.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Trace extremely small and large rigidity-to-weight ratios through the scaled fallback. Compare length and the consumer’s piece count.

Requested result: Euler-Bernoulli elastogravitational bending length `(B / (density * gravity))^(1/3)` in metres with validation findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.bendingLength` delegating to `src/internal/cord-mechanics/elastogravitationalLength.ts`).

The formula depends solely on `bend`, `density`, and `gravity` and serves any elastic rod or cord without subject-specific branches, geometry queries, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Short-circuits immediately to `0` when `bend === 0` after input validation and executes one `pow` in normal binary64 range (`12/12` passed).
- Physical response: Reviewed and inapplicable. Closed-form dimensional length scale with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single material property with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. No swept interval or clearance proof is performed.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form power with zero solver rounds.
- Approximation: Reviewed and applied. Exact formula `(B / (density * gravity))^(1/3)`, switching to split cube roots `pow(bend, 1/3) / (pow(density, 1/3) * pow(gravity, 1/3))` whenever `density * gravity` or `bend / (density * gravity)` falls below `MIN_NORMAL` or overflows, preserving precision across extreme scales (`1e-300` to `1e200`, verified in `AutoMoviePhysicsCordMechanics.test.ts` `11/11`).
- Total cost: Reviewed and applied in `elastogravitationalLength.ts` (`12/12` passed): normal-range valid inputs take one `pow` and return `{ success: true, value }` directly without allocating `measureProperty` descriptor tuples or closures, entering `measureProperty` only on invalid or overflowing/underflowing inputs.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because the O(1) closed-form scalar formula has no persistent structure to prepare ahead of reads.

No duplicate calculations or global caches exist (`pieceLengthForBending` delegates to `elastogravitationalLength`), and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` against fresh `structuredClone(input)`.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForBending

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check the transition between bending-limited and unconstrained lengths, including monotonicity after a stiffness edit.

Requested result: target cord segment length in metres derived from elastogravitational bending length divided by `piecesPerBend`, floored by `whole / maxPieces` for limp cords, with findings for omitted defaults or invalid ranges in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.pieceLengthForBending` delegating to `src/internal/cord-mechanics/cordPieceLengthForBending.ts`).

Every input (`bend`, `density`, `gravity`, `whole`, `piecesPerBend`, `maxPieces`) maps directly to the result or missing-default warnings with no subject-specific branches, static geometry queries, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `cordPieceLengthForBending.ts` (`12/12` passed): fast-paths explicit valid inputs directly to `{ success: true, value }` after `elastogravitationalLength(props)` without allocating `warnings` or a second `measureProperty` wrapper, while preserving ordered missing-default warnings and independent field errors on incomplete or invalid inputs.
- Physical response: Reviewed and inapplicable. Discretization length formula with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single cord parameter with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial pruning exist.
- Continuous clearance: Reviewed and inapplicable. No motion interval or clearance bound is checked.
- Contact and convergence: Reviewed and inapplicable. Closed-form formula with zero solver rounds.
- Approximation: Reviewed and applied. Uses exact `Math.max(span / piecesPerBend, whole / maxPieces)` with explicit missing-default warnings for `DEFAULT_PIECES_PER_BEND = 2` and `DEFAULT_MAX_PIECES = 32`, and rejects overflowing or underflowing final segment lengths (`!(value > 0 && value < Infinity)`).
- Total cost: Reviewed and applied in `cordPieceLengthForBending.ts` (`12/12` passed): O(1) arithmetic with direct fast-path return on explicit valid inputs, eliminating intermediate `warnings` and `floor` `measureProperty` allocations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `cordPieceLengthForBending` is an O(1) scalar rule reusing `elastogravitationalLength` rather than duplicating the cube-root logic.

No global cache exists, and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` (including negative range findings) against fresh `structuredClone(input)`.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.chordError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Evaluate the sagitta at small curvature and near the limiting chord. Compare the value with the geometric deviation used in subdivision.

Requested result: exact circular-arc sagitta deviation bound (m) for a chord of length `piece` on a curve of maximum curvature `curvature` (including `0` and `Infinity`), with findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.chordError` delegating to `src/internal/cord-mechanics/chordDeviationError.ts`).

The calculation depends only on `curvature` and `piece`, serves any cord or strand caller without subject-specific branches, and delegates no static geometry query or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Short-circuits on `curvature === Infinity` and `ratio >= 1` to return `piece / 2` without calling `Math.sqrt` (`12/12` passed).
- Physical response: Reviewed and inapplicable. Geometric sagitta formula with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single scalar relation with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Static chord-to-arc deviation formula, not a swept clearance proof.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form expression with zero solver rounds.
- Approximation: Reviewed and applied. Computes exact circular-arc sagitta in cancellation-free rationalized form `(half * ratio) / (1 + Math.sqrt(1 - ratio * ratio))` where `half = piece / 2` and `ratio = half * curvature`, transitioning continuously to the folded-corner bound `piece / 2` for `ratio >= 1` or `curvature === Infinity`, and rejecting underflow to `0` on positive inputs via `measureProperty`.
- Total cost: Reviewed and applied in `chordDeviationError.ts` (`12/12` passed): O(1) arithmetic (at most one `sqrt`) with direct fast-path return on valid representable inputs without allocating `measureProperty` descriptor tuples or closures.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `chordDeviationError` is an O(1) closed-form scalar calculation with no reusable hierarchy or invariant table.

No duplicate calculations or global caches exist, and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` against fresh `structuredClone(input)` and initial state.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForDeviation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Round-trip the chosen length through the deviation law near the limit and under exponent scaling. Check that the requested tolerance is retained.

Requested result: longest chord length (m) keeping exact circular-arc sagitta error at or below `deviation` for maximum curvature `curvature` (returning `Infinity` when `curvature === 0`), with findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.pieceLengthForDeviation` delegating to `src/internal/cord-mechanics/chordPieceForDeviation.ts`).

The calculation reads only `curvature` and `deviation`, serves any cord discretization caller without subject-specific branches, and stays strictly within Physics discretization ownership. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Short-circuits immediately to `{ success: true, value: Infinity }` for `curvature === 0 && deviation > 0` without calling `measureProperty`, and short-circuits to `2 * deviation` when `deviation * curvature >= 1` (`12/12` passed).
- Physical response: Reviewed and inapplicable. Closed-form inverse sagitta formula with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single scalar discretization rule with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial tests exist.
- Continuous clearance: Reviewed and inapplicable. Static chord-length bound with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form formula with zero solver rounds.
- Approximation: Reviewed and applied. Uses exact circular-arc inversion `2 * Math.sqrt((2 - ratio) * (deviation / curvature))` in normal range and split roots `2 * Math.sqrt(2 - ratio) * (Math.sqrt(deviation) / Math.sqrt(curvature))` for extreme scales (`1e200`, `1e-200`) with continuous folded bound `2 * deviation` for `ratio >= 1` or `curvature === Infinity` (`12/12` passed).
- Total cost: Reviewed and applied in `chordPieceForDeviation.ts` (`12/12` passed): normal-range valid inputs (`2^-1022 <= deviation / curvature <= MAX_VALUE / 2`) evaluate a single `Math.sqrt((2 - ratio) * square)` and return directly without `measureProperty` descriptor/closure allocations, falling back to split roots on extreme exponents.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `chordPieceForDeviation` is an O(1) scalar inversion with no hierarchy or persistent state to prepare.

No duplicate calculations or global caches exist, and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` against fresh `structuredClone(input)` and initial state.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.equivalentCircularRadius

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare the equivalent area with both orders of width and height and include the extreme-area path.

Requested result: area-equivalent circular radius `sqrt(width * thickness / pi)` in metres for a rectangular flat cord cross-section, with findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.equivalentCircularRadius` delegating to `src/internal/cord-mechanics/rectangularEquivalentRadius.ts`).

The formula depends solely on `width` and `thickness` and serves any rectangular strap, ribbon, or cord caller without subject-specific branches, static geometry queries, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Computes only the requested scalar radius from `width` and `thickness` (`12/12` passed).
- Physical response: Reviewed and inapplicable. Closed-form cross-section conversion with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single scalar property with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial tests exist.
- Continuous clearance: Reviewed and inapplicable. No swept interval or clearance proof is performed.
- Contact and convergence: Reviewed and inapplicable. Closed-form formula with zero solver rounds.
- Approximation: Reviewed and applied. Exact area equivalence `(Math.sqrt(width) * Math.sqrt(thickness)) / ROOT_PI`, splitting roots to prevent `width * thickness` overflow/underflow at extreme scales (`1e200`, `1e-200`, verified in `12/12`).
- Total cost: Reviewed and applied in `rectangularEquivalentRadius.ts` (`12/12` passed): hoists `ROOT_PI = Math.sqrt(Math.PI)` once at module scope and fast-paths valid representable inputs directly without `measureProperty` tuple/closure allocations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `rectangularEquivalentRadius` is an O(1) scalar formula requiring no per-request preparation beyond module-level `ROOT_PI`.

No duplicate calculations or global caches exist, and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` against fresh `structuredClone(input)` and initial state.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingFromMoments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check the product of modulus and moment at scale boundaries and the result passed to the bending-length calculation.

Requested result: principal-axis flexural rigidity `bend * ratio` (N*m^2) transferred by a homogeneous section's second-moment ratio, with findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.bendingFromMoments` delegating to `src/internal/cord-mechanics/bendingFromMoments.ts`).

The calculation depends solely on `bend` and `ratio`, serves any homogeneous section transfer across callers without subject-specific branches, and keeps Physics ownership clean. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Computes only `bend * ratio` after validating `bend >= 0` and `ratio > 0` (`12/12` passed).
- Physical response: Reviewed and inapplicable. Closed-form beam-section scaling with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single scalar property with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. No swept interval or clearance proof is performed.
- Contact and convergence: Reviewed and inapplicable. Closed-form multiplication with zero solver rounds.
- Approximation: Reviewed and applied. Exact homogeneous Euler-Bernoulli transfer `bend * ratio`, rejecting overflow and underflow to zero when `bend > 0` via `measureProperty`.
- Total cost: Reviewed and applied in `bendingFromMoments.ts` (`12/12` passed): O(1) arithmetic (one multiplication) with direct fast-path return on valid representable inputs without `measureProperty` descriptor tuple or closure allocations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because a single scalar multiplication needs no per-request preparation or persistent cache.

No duplicate calculations or global caches exist, and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` against fresh `structuredClone(input)` and initial state.

- satisfied: false

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Exchange the two section dimensions to exercise the bending axis. Compare the downstream rigidity with the rectangular second moment.

Requested result: in-plane flexural rigidity `bend * (width / thickness)^2` (N*m^2) of a homogeneous rectangular cord cross-section from its out-of-plane rigidity `bend`, with findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity` delegating to `src/internal/cord-mechanics/rectangularInPlaneBending.ts`).

The calculation depends solely on `bend`, `width`, and `thickness`, serves any rectangular cord or ribbon without subject-specific branches, and keeps Physics ownership clean. Full unit file `src/services/AutoMoviePhysicsCordMechanics.test.ts` passed (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Short-circuits immediately to `0` when `bend === 0` after input validation and executes only the ratio square on valid positive inputs (`12/12` passed).
- Physical response: Reviewed and inapplicable. Closed-form section rigidity ratio with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single scalar property with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial tests exist.
- Continuous clearance: Reviewed and inapplicable. No swept interval or clearance proof is performed.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form expression with zero solver rounds.
- Approximation: Reviewed and applied. Exact `bend * (width / thickness)^2` with a split-root fallback `((Math.sqrt(bend) * width) / thickness)^2` whenever `width / thickness === Infinity`; whenever `width / thickness` underflows to `0` (`< 2^-1075`), `(width / thickness)^2 < 2^-2150` so `bend * (width / thickness)^2 < 2^-1126` genuinely underflows binary64 for every finite `bend` and is refused as range loss (`AutoMoviePhysicsCordMechanics.test.ts` `12/12` passed verifying `bend = 1e-320, width = 1e300, thickness = 1e-10`, `bend = 1e300, width = 1e-100, thickness = 1e100`, and refusal of unrepresentable `bend = 1e300, width = 1e-200, thickness = 1e200`).
- Total cost: Reviewed and applied in `rectangularInPlaneBending.ts` (`12/12` passed): O(1) arithmetic (one division and two multiplications on normal inputs) with direct fast-path return on valid representable inputs without `measureProperty` descriptor tuple or closure allocations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `rectangularInPlaneBending` is an O(1) closed-form scalar formula requiring no per-request preparation.

No duplicate calculations or global caches exist, and `src/services/AutoMoviePhysicsCordMechanics.test.ts` (`12/12`) verifies `restores span, division, density and each material result after edits` against fresh `structuredClone(input)` and initial state.

- satisfied: false
