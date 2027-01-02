# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.fitLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`fitLength` forwards total length, free ends and hold separation plus stretchability to `src/internal/cord-mechanics/fitCordLength.ts#fitCordLength`. It returns whether replacement length is needed, original held length, adopted held length (exact separation when taut or too short) and adopted whole length, with range findings for invalid lengths. All values are the caller's and no branch names a subject.

Physics owns cord length admission; the operation computes lengths, not animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs return before adoption arithmetic; a taut or overlapping line reuses the hold separation without an iterative solve.
- Animation separation: Reviewed and applied. The calculation is algebraic; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One cord length is resolved with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No spatial pairs exist.
- Continuous clearance: Reviewed and inapplicable. Length is a static property.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied to rounding. A length differing from separation by rounding alone is treated as taut using the `TAUT_ROUNDING` allowance; positive stretchable excess is preserved exactly within binary64.
- Total cost: Reviewed and applied. Constant arithmetic and comparisons, no allocation, no state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads arguments only and keeps nothing; edit/undo returns fresh length values and no cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`density` forwards bare mass, spread mass and rest length to `src/internal/cord-mechanics/cordDensity.ts#cordDensity`, returning `(mass + spread) / length` with range findings for negative mass/spread or nonpositive length. Inputs are caller values and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid values return before division; valid values take one addition and one quotient.
- Animation separation: Reviewed and applied. Closed-form calculation; no dynamics simulation, pose override or input mutation occurs.
- Relative-frame coupling: Reviewed and inapplicable. One scalar result with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static density.
- Geometric refinement: Reviewed and inapplicable. No solver rounds.
- Approximation: Reviewed and inapplicable. Direct quotient with binary64 rounding; no interpolation or fit.
- Total cost: Reviewed and applied. Constant scalar work, no allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads arguments only, retains nothing; edits reproduce fresh results, no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.divide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`divide` forwards cord type, span lengths, bending segment length and deviation limit to `src/internal/cord-mechanics/divideCord.ts#divideCord`. It returns segment counts per span and distinct particle count (counting a closed seam once) before particles are allocated, with findings for invalid spans, lengths or limits. Inputs are caller values and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One pass checks span count/order and computes at most one quotient per span; an invalid input returns before counts are built; no particles are allocated.
- Animation separation: Reviewed and applied. Geometric division only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Spans are divided independently along one cord with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. No interval clearance is asserted.
- Geometric refinement: Reviewed and applied to span division bounds. Counts are chosen from the stricter of bending length and each deviation limit; `ceil` ensures each segment stays within the requested limit, and closed seams are unified.
- Approximation: Reviewed and applied. Segment count uses outward rounding of the length/limit ratio so the discrete division does not undershoot the requested bound; no curve fit is generated here.
- Total cost: Reviewed and applied. O(span count) checks and divisions, one counts array, no particle allocation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads arguments only and retains nothing; no cache or prepared geometry. Edits produce fresh counts.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.catenaryCurvature

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`catenaryCurvature` forwards anchors, total length and optional gravity direction to `src/internal/cord-mechanics/catenaryCurvatureBound.ts#catenaryCurvatureBound`. It returns an upper bound on the greatest curvature of a hanging inextensible catenary between anchors: zero for a taut cord and Infinity where the cord can hang folded; without gravity it assumes the Y axis and records a warning. Inputs are caller values and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid length/anchors or zero gravity return findings; a taut cord returns zero curvature directly; the bound is computed from anchor distance and length without solving the catenary.
- Animation separation: Reviewed and applied. Static curvature bound only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One span between two anchors has no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Curvature is static; no interval clearance claim.
- Geometric refinement: Reviewed and inapplicable. The closed-form bound needs no iteration.
- Approximation: Reviewed and applied. The bound is conservative (nonnegative, Infinity when the ratio allows folding) and uses outward-rounded checks at fold thresholds; no interpolation.
- Total cost: Reviewed and applied. Constant arithmetic per call, no allocations beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless direct calculation from arguments; edit/undo gives fresh bound; no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bendingLength` forwards flexural rigidity, linear density and gravity to `src/internal/cord-mechanics/elastogravitationalLength.ts#elastogravitationalLength`, returning `(bend / (density * gravity))^(1/3)` with range findings for invalid values or unrepresentable output. Inputs are caller values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs return before the quotient/root; valid values take one quotient and one cube root.
- Animation separation: Reviewed and applied. Closed form; no dynamics simulation, pose override or input mutation.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static value.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement; cube root is direct.
- Approximation: Reviewed and applied. Extreme magnitudes use direct range checks for overflow/underflow; ordinary values use direct binary64 arithmetic with no fit.
- Total cost: Reviewed and applied. Constant arithmetic, no allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads arguments only, keeps nothing; no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForBending

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pieceLengthForBending` forwards bending rigidity, density, gravity, whole length, pieces per bending length and max piece cap to `src/internal/cord-mechanics/cordPieceLengthForBending.ts#cordPieceLengthForBending`. It returns the target segment length from the elastogravitational bending length and whole length, with findings for invalid inputs. Inputs are caller values and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs return before division; still/limp zero bending returns the cap or whole length as specified without unnecessary root work.
- Animation separation: Reviewed and applied. The segment length is algebraic; no dynamics simulation starts, no pose is overridden and no input is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static target length.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement; uses closed-form cube root and ratio.
- Approximation: Reviewed and applied. Target length uses the direct bending-length formula and conservative choice against the whole/cap; roundings stay within revealed bounds and invalid overflow/underflow returns findings.
- Total cost: Reviewed and applied. Constant arithmetic per call, no allocations beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless direct calculation; no cache or retained state.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.chordError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`chordError` forwards maximum curvature and piece length to `src/internal/cord-mechanics/chordDeviationError.ts#chordDeviationError` and returns the circular-arc sagitta `R - sqrt(R^2 - (piece/2)^2)` or `piece/2` for folded corners, rounded upward within normal binary64 range. Inputs are caller values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid negative values return findings; zero curvature or zero piece returns zero directly; algorithm chooses stable cancellation-free expression.
- Animation separation: Reviewed and applied. Closed-form geometric bound; no dynamics simulation starts, no pose is overridden and no input is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No candidate pairs.
- Continuous clearance: Reviewed and inapplicable. Local chord error is static.
- Geometric refinement: Reviewed and inapplicable. No root refinement; closed form with threshold branch.
- Approximation: Reviewed and applied. Formula is the exact circular-arc bound with ratio rounded up by `2 * EPSILON` and result widened by `4 * EPSILON` to cover six roundings; folded corner uses piece/2 bound.
- Total cost: Reviewed and applied. Constant arithmetic, no allocations beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless direct calculation; no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForDeviation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pieceLengthForDeviation` forwards curvature and maximum sagitta deviation to `src/internal/cord-mechanics/chordPieceForDeviation.ts#chordPieceForDeviation`. It returns the longest circular-arc chord keeping sagitta at or below deviation, rounded down, with Infinity for zero curvature or infinite deviation and `2*deviation` for folded corners. Inputs are caller values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Degenerate straight/infinite cases return Infinity before the root; invalid inputs return findings; folded ratio uses `2 * deviation` directly.
- Animation separation: Reviewed and applied. Closed-form bound; no dynamics simulation, pose override or input mutation.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static target length.
- Geometric refinement: Reviewed and inapplicable. No iterative root refinement; direct square-root inverse formula.
- Approximation: Reviewed and applied. Scaling avoids overflow/underflow; INWARD factor `1 - 4*EPSILON` rounds the chord down to keep sagitta bound, with up to eight roundings covered.
- Total cost: Reviewed and applied. Constant arithmetic, no allocations beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless direct calculation; no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.equivalentCircularRadius

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`equivalentCircularRadius` forwards rectangular width and thickness to `src/internal/cord-mechanics/rectangularEquivalentRadius.ts#rectangularEquivalentRadius`, returning the area-equivalent radius `sqrt(width * thickness / pi)` with range findings for nonpositive dimensions or unrepresentable output. Inputs are caller values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid dimensions return findings before evaluation; valid dimensions use one product, quotient and square root.
- Animation separation: Reviewed and applied. Closed-form geometry; no dynamics simulation, pose override or mutation.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static section size.
- Geometric refinement: Reviewed and inapplicable. No iteration.
- Approximation: Reviewed and applied. Direct binary64 formula with outward-checked overflow/underflow; no interpolation.
- Total cost: Reviewed and applied. Constant arithmetic, no allocations beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless; no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingFromMoments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bendingFromMoments` forwards principal-axis rigidity and ratio to `src/internal/cord-mechanics/bendingFromMoments.ts#bendingFromMoments`, returning `bend * ratio` with range findings for negative bend or nonpositive ratio or unrepresentable output. Inputs are caller values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs return findings before multiplication; valid values take one product.
- Animation separation: Reviewed and applied. Closed form; no dynamics simulation, pose override or mutation.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static rigidity.
- Geometric refinement: Reviewed and inapplicable. No iteration.
- Approximation: Reviewed and applied; direct product with range checks; zero bend returns zero.
- Total cost: Reviewed and applied. Constant arithmetic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless; no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`inPlaneBendingRigidity` forwards width, thickness and out-of-plane rigidity to `src/internal/cord-mechanics/rectangularInPlaneBending.ts#rectangularInPlaneBending`, returning `bend * (width / thickness)^2` with range findings for invalid values or unrepresentable output. Inputs are caller values; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid dimensions return findings; valid values use one quotient, one square and one product.
- Animation separation: Reviewed and applied. Closed-form section law; no dynamics simulation, pose override or input mutation.
- Relative-frame coupling: Reviewed and inapplicable. One scalar with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Static rigidity.
- Geometric refinement: Reviewed and inapplicable. No iteration.
- Approximation: Reviewed and applied; direct formula with scale-aware overflow checks, no fit.
- Total cost: Reviewed and applied. Constant arithmetic, no allocations beyond findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless; no cache.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.settleSpan

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`settleSpan` forwards the caller's two holds, ordered piece lengths, density, stretch, bending, gravity and standing loads, plus optional work observer, to `src/internal/cord-mechanics/settleCordSpan.ts#settleCordSpan`. It returns hold/end/load places and a `strays` bound for bending under least-energy rest, with findings for invalid geometry, mass, stretch, density, gravity or moving loads. Physics owns the rest solve; caller supplies geometry and loads; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid props return findings before solving; loads with null mass produce a missing error; moving loads are reported as undecided rather than violating rest assumptions; work observer charges named passes before reading.
- Animation separation: Reviewed and applied to the explicitly requested non-animation rest solve. The operation computes static equilibrium places only; no animation generation, playback or fallback is simulated, no authored pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. One cord chain hangs between its two fixed holds with independent piece segments and loads; pieces share internal tension along one chain group of size equal to the piece count, with no external carrier re-simulated.
- Clearance pruning: Reviewed and inapplicable. The rest has no guide, solid or stream contact; no spatial candidate pairs are checked.
- Continuous clearance: Reviewed and inapplicable. Rest state only; no time interval or surface clearance is asserted.
- Geometric refinement: Reviewed and applied to the rest solve. `solveSpanPull.ts` solves the hanging polygon with bounded Newton rounds (at most 100 rounds and 53 backtracking trials per round) after checking for folded solutions; a non-converged or folded iteration returns an undecided error rather than an unproved rest.
- Approximation: Reviewed and applied to bending. `strays` bounds how far a finite bending resistance can move a point from the limp least-energy shape using the bend energy and Cauchy inequality with `sqrt(C E / 2)`; loads with speed/mass uncertainty remain undecided, and no catenary interpolation outside the piece model is claimed.
- Total cost: Reviewed and applied. The solve reads each piece/load once before passes, walks pieces linearly for polygon tension, and bounds Newton trials; `work` charges each pass. Newton vectors and scratch are small fixed rows, and a complete accepted polygon avoids extra smooth-catenary or relaxation passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The solve owns its local piece tables, load rows and Newton scratch; `work` is optional and changes no result, with throwing observer leaving no answer. No request data is retained after return and no global cache exists; edits or restored props are solved anew.

- satisfied: true
