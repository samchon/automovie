# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.prove

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: one-sided conservative distance proof (`IProof`: `{ gap, nested }` or `null`) proving two placed surfaces `a` and `b` stay farther apart than `least` after deducting vertex error and frame-rounding error, owned by Physics (`AutoMoviePhysicsSurfaceGap.prove` delegating to `src/internal/surface-gap/proveGap.ts`).

Every step traces directly to `a`, `b`, and `least` over caller-prepared `ISurface` handles, leaving failure (`null`) to `AutoMoviePhysicsSurfaceCrossing` with no subject-specific branches or kinematics scheduling. The historical `src/services/AutoMoviePhysicsSurfaceGap.test.ts` (23/23) and `src/internal/surface-gap/boundGapRounding.test.ts` (2/2) passed in the CI engine suite.

`src/internal/surface-gap/proveGap.ts` asks for one strict lower bound on the separation at a single pose. Physics returns `null` when the published lower endpoint cannot clear `least`. Render can then inspect the pair. A cut, nesting, or an open mesh can demand different work regardless of the model. All historical cases on this page precede the changes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The inverse of a nearly flat frame amplifies rounding. `boundBoxGap.ts` previously treated the computed inverse product as an exact coordinate change. A rounded sum of errors could also admit a proof whose published gap equals the requested minimum. Physics must bound projections from the supplied frames and compare the final downward-rounded result.

- Requested work: Reviewed and applied. An empty input yields an infinite gap without a search. A box proof avoids all vertex reads. Otherwise `readGapSide.ts` uses the rest hierarchy for an unbent shape and the posed hierarchy for a bend. A shape with no triangles left after welding also yields an infinite gap.
- Physical response: Reviewed and inapplicable. Static conservative separation proof with zero dynamic simulation starts.
- Coupling: Reviewed and inapplicable. Proves separation for one pair of placed surfaces independently.
- Collision pruning: Reviewed and applied. A single pair uses at most six candidate directions from the two inverse frames. Only unresolved boxes enter `measureSurfaceGap.ts`. At worst all F by G triangle pairs survive. A surviving gap requires at most one winding test per connected piece per closed opposing surface after its local box admits the representative.
- Continuous clearance: Reviewed and inapplicable. This is a static lower bound. Only a separate motion proof can rule out a collision between poses.
- Contact and convergence: Reviewed and applied. Zero correction rounds. A surviving leaf asks Geometry for a crossing when its box overlaps and for a nearest feature if no crossing is found. The witness suggests one direction. The lower gap must still exceed the combined threshold. Zero directions, unusable feature distances or insufficient separation give no proof.
- Approximation: Reviewed and applied. `boundBoxGap.ts` uses inverse rows only to suggest directions. `upperFrameProduct.ts` and `upperSum` project the original affine boxes outward. Rescaling gives a component of magnitude one. Positive separation divides by the upper norm and rounds down. Negative separation uses the lower norm one. The final lower subtraction charges the two vertex errors and frame rounding before comparison. Singular frames or uncertainty can leave a pair unresolved. The hierarchy's triangle distances and winding accuracy still need independent checks.
- Total cost: Reviewed and applied. K partners reuse at most one inverse per fixed slot. A box proof reads zero triangle vertices. For D active levels in [measureSurfaceGap](../../src/internal/surface-gap/measureSurfaceGap.ts), two six-double boxes per level replace reprojecting the stationary parent for both children. The previous leaf query allocated three buffers per visited leaf pair. Now at most one six-double box and one nine-double corner row per B leaf slot survive for the walk, plus one [feature workspace](../../src/internal/surface-gap/prepareTriangleGap.ts) on demand. Adjacent uses of the same B leaf reuse its placed corners. No matched release or operation run covers these bounds.

The tree descent still used an approximate relative inverse as a metric. On a nearly singular frame a rounded box gap can skip a closer leaf. A nearest-feature distance rounded up also cannot certify its own lower bound. Physics must project conservative node boxes in a common frame and require an independent lower bound on surviving triangles from Geometry’s feature direction. The old per-leaf allocations grew with the number of visited leaf pairs.

`doesPieceLieWithin` bounds the error of mapping one vertex per connected component by mapping back to world coordinates with directed products and sums. Only a residual shorter than the proven world gap permits the local box and winding decision. An inversion failure on a closed holder excludes containment only for an exactly singular determinant. Other unresolved cases return `null`. Include strongly sheared holders and large shared translations in the independent nesting controls.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Operating on caller-prepared `ISurface` handles (reusing `extent`, `place`, and lazy `shape.form()` BVH) and returning a reusable `IProof` (which records `a` and `b` slots for `holds()`) is justified because one proof can certify many subsequent small moves via `holds()` at O(1) cost.

The earlier `AutoMoviePhysicsSurfaceGap.test.ts` (`24/24`) verifies `checks a shared proof and a stationary way against fresh geometry after moves and undo`.

`readGapInverse.ts` stores the inverse, including a failed inversion, on its owning slot. `prepareSurfaceCrossing.ts` invalidates it when the frame changes. `measureSurfaceGap.ts` compares world bounds. `doesPieceLieWithin.ts` owns the relative map for nesting. The proof records the ordered slots. A second slot cannot modify a captured bend. The earlier flat, mirrored, nested and shared proof controls in `AutoMoviePhysicsSurfaceGap.test.ts` need a new run and consumer checks.

A failed inverse need not mean the holder is flat. A tiny but nonsingular frame or a poorly conditioned map can place a component representative on the wrong side. [doesPieceLieWithin](../../src/internal/surface-gap/doesPieceLieWithin.ts) must distinguish exact singularity from failed inversion and compare the representative’s world-space residual to the gap before trusting either the box or the winding query.

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.holds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: boolean certificate telling whether a previously proven separation `proof` still holds for moved placements `a` and `b` (including `nested` invariance) without re-running BVH distance queries, owned by Physics (`AutoMoviePhysicsSurfaceGap.holds` delegating to `src/internal/surface-gap/holdsGap.ts`).

`holdsGap.ts` treated the computed map as exact on the first body. A shared contraction can reduce a positive gap below unchanged vertex uncertainty even with no relative motion in the old frame. Physics must charge the displacement of both mapped boxes and account for amplification of current uncertainty.

The check derives strictly from the original proven slots in `proof` and the current `a`/`b` placements (rejecting shape changes, bent vertex changes, error changes, or singular frames with `false`), with no subject-specific branches or kinematics scheduling. The historical `AutoMoviePhysicsSurfaceGap.test.ts` (23/23) and `boundGapRounding.test.ts` (2/2) passed in the CI engine suite.

The proof supplies only a separation and nesting decision for the same ordered shapes. A moved pair cannot borrow the old numerical distance. Shape, captured coordinate or error changes force a fresh decision. The cited unit runs predate the map residual calculation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `isSame` compares both shape handles, local arrays and vertex errors before accessing the maps. Unchanged slots and empty surfaces require no inversion. A failed inverse or singular map returns false without any tree descent.
- Physical response: Reviewed and inapplicable. Pure kinematic relative-displacement bound with zero simulation starts.
- Coupling: Reviewed and inapplicable. Checks one proven pair independently.
- Collision pruning: Reviewed and applied. `holdsGap.ts` checks both transformed extents against the original placements. A successful bound skips the entire pair search. A failed one certifies nothing and permits no exclusion.
- Continuous clearance: Reviewed and applied to the separation and nesting implication only. In the original proof frame, straight segments between corresponding vertices move by at most the two displacement bounds. Their sum below the old gap preserves separation along this interpolation and thus preserves nesting under the invertible map. This does not certify the actual motion between sampled poses.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form matrix-bound inequality with zero solver rounds.
- Approximation: Reviewed and applied. For each row of the composed map, `displacement` encloses the residual translation plus each coefficient error times the largest absolute local coordinate. The upper norm bounds all eight corners. The larger of the maximum absolute row and column sums bounds the operator norm, so shared contraction cannot hide amplified current vertex uncertainty. A failed bound returns false.
- Total cost: Reviewed and applied. For a moved pair at most two inversions, one composition and two 3 by 4 residual calculations replace a fresh dual-tree descent. The synchronous map and inverse buffers hold 24 doubles combined. The public 8 and 16 reuse cases observe vertex reads and typed arrays. No matched work, allocation or accuracy run covers both residuals.

A non-finite inverse or a determinant whose products underflow can invalidate a change of frame. Treat an unbounded or unresolved inverse as unavailable. An identical pair can reuse the original proof.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reusing an `IProof` across moved placements via `holds()` is justified because the original proof records the reference slots and proven `gap`, avoiding repeated BVH distance queries as long as relative motion stays inside `gap`.

The earlier `AutoMoviePhysicsSurfaceGap.test.ts` (`24/24`) verifies `checks a shared proof and a stationary way against fresh geometry after moves and undo` across `x = 2, 0.75, 2`.

The two synchronous work arrays in `holdsGap.ts` store no results and never escape. They are overwritten before use with no intervening user callback. The proof retains the original slots across drift, so small changes cannot reset its reference. A shared scale change, singular change, error edit and undo still need comparison against fresh decisions.

[invertGapFrame](../../src/internal/surface-gap/invertGapFrame.ts) now refuses an unresolved determinant including possible cofactor underflow, and rejects nonfinite inverse entries. [boundGapRounding](../../src/internal/surface-gap/boundGapRounding.ts) includes an absolute subnormal term. The shared motion callers still require a full run at the same revision.

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.prepareWay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: reusable motion-way handle (`IWay`) joining start and end `ISurface` placements (`from`, `to`) with conservative endpoint uncertainty `unsure` and lazily memoized rigid turn (`turn()`), arc sagitta (`arc()`), and bent-vertex sweep (`sweep()`) shared across all partner pairs, owned by Physics (`AutoMoviePhysicsSurfaceGap.prepareWay` delegating to `src/internal/surface-gap/prepareGapWay.ts`).

All outputs trace directly to `from` and `to` with no subject-specific branches, static geometry ownership leaks, or kinematics scheduling. At the earlier review, `AutoMoviePhysicsSurfaceGap.test.ts` (23/23) and `boundGapRounding.test.ts` (2/2) passed in the CI engine suite.

A rounded sum of endpoint errors could lose the smaller term. A short turn could also lose its entire chord deviation in the subtraction of a cosine from one. Physics owns both bounds. The earlier results do not cover the current changes.

[prepareGapWay](../../src/internal/surface-gap/prepareGapWay.ts) binds Render's [ordered endpoints](../../../render/src/internal/inspection-identity/prepareMotionWayReader.ts). A repeated slot used to repeat its error calculation. A fixed linear frame needs no turn to establish zero chord error. The reverse decomposition is retained on first backward traversal. [readGapTurn](../../src/internal/surface-gap/readGapTurn.ts) must account for skew because the sum of aligned axes can exceed the Euclidean norm of their lengths. [measureGapShift](../../src/internal/surface-gap/measureGapShift.ts) must preserve a nonzero discrepancy whose square underflows.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `prepareGapWay.ts` reads two placed slots and their placement errors. A partner that needs no turn, arc or swept tree builds none. Each requested quantity has a separate readiness state, including an unavailable turn.
- Physical response: Reviewed and inapplicable. Two prescribed endpoints define translation, rotation or vertex chords. There is no unknown response and no simulation start.
- Coupling: Reviewed and inapplicable. Each way uses one surface independently of its future partners, with zero reaction groups.
- Collision pruning: Reviewed and applied. Preparing a way performs zero pair, node, projection or winding tests. [sweepGapWay](../../src/internal/surface-gap/sweepGapWay.ts) builds shared triangle bounds only after a possible bending encounter.
- Continuous clearance: Reviewed and applied. The larger outward sum of the stated error and the coordinate rounding bound covers both ends. For a uniform rotation, the second derivative with respect to interval share has norm at most radius times angle squared. `measureTurnArc.ts` uses the interpolation remainder of one eighth of that bound and adds the fitted frame error. A straight vertex path has zero curvature.
- Contact and convergence: Reviewed and inapplicable. There are zero contact iterations. A failed rigid decomposition stays unavailable and cannot establish a bound.
- Approximation: Reviewed and applied. `readGapTurn.ts` uses Geometry's scaled norm for the turn and an upper norm for the box radius. `upperProduct`, three applications of `upperHalf` and `upperSum` preserve small positive remainders. A missing turn leaves the motion unresolved.
- Total cost: Reviewed. For K partners that all demand the same rotation, one shared way decomposes it once and computes at most one arc. K separate ways can repeat both K times. The 8- and 16-partner allocation and repeated vertex-read controls in `AutoMoviePhysicsSurfaceGap.test.ts` await a run on the revised source.

For K backward traversals the reverse translation, origin and pole require three typed arrays per distinct way instead of 3K. A repeated slot needs one endpoint error evaluation instead of two. No matched allocation run covers this change.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparing an `IWay` once before testing against multiple partner ways in `boundMeeting` and `sinksNoDeeper` is justified because turn decomposition, rotation-arc height, and swept bounding data depend only on `(from, to)` and are invariant across all partner pairs.

All memoization lives strictly inside the caller-owned `IWay` object with no global cache, and `AutoMoviePhysicsSurfaceGap.test.ts` (`24/24`) verifies `sharedAllocs < freshAllocs` and `checks a shared proof and a stationary way against fresh geometry after moves and undo`.

The retained arc now depends on the prepared radius, angle and endpoint mismatch. The earlier pose editing and restoration results predate this change.

The reverse traversal shares only its own ordered endpoints. A change to either endpoint requires a new way. Public repeated partner and edit cases remain unverified on this revision.

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.boundMeeting

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: conservative meeting-time sub-interval (`IMeeting`: `{ from, to }` in `[0, 1]`, or `null` when proven separated over the whole interval) for two moving surfaces `a` and `b` at `tolerance`, owned by Physics (`AutoMoviePhysicsSurfaceGap.boundMeeting` delegating to `src/internal/surface-gap/boundGapMeeting.ts`).

The interval derives solely from the prepared ways `a` and `b` and `tolerance` via conservative advancement (`boundTurningMeeting`) for unbent rigid/affine pairs and swept separation (`proveBendingPassage`) for bent pairs, with no subject-specific branches or kinematics scheduling. At the earlier review, `AutoMoviePhysicsSurfaceGap.test.ts` (23/23) and `boundGapRounding.test.ts` (2/2) passed in the CI engine suite.

The earlier shared-motion shortcut used only the relative endpoint frames. Two centres can exchange places on straight paths while both bodies turn by half a revolution. The frames agree at both ends but the centres coincide halfway. Physics must retain that possible contact. The earlier results do not cover the current changes.

[boundTurningMeeting](../../src/internal/surface-gap/boundTurningMeeting.ts) must include uncertainty at both ends when comparing two translations. For the 60-degree case in [the public suite](../../src/services/AutoMoviePhysicsSurfaceGap.test.ts), 0.13 m of relative separation at each end becomes about 0.11258 m halfway along the chords. The combined radius is 0.125 m. The common-turn expectation conflicts with these paths. The possible interval must reach [Render](../../../render/src/internal/inspection-identity/boundPairMeeting.ts). The premise needs independent verification.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `boundGapMeeting.ts` keeps the full interval when topology changes, including a surface that starts empty. Only an unchanged empty shape excludes the pair. For two fixed linear frames `boundTurningMeeting.ts` can skip both turn decompositions when the upper bound on relative translation fits the tolerance. A changed frame must go through the motion calculation.
- Physical response: Reviewed and inapplicable. This bounds a time interval over supplied motion with zero simulation starts and no impulse computation.
- Coupling: Reviewed and inapplicable. Relative velocity combines both prescribed surfaces for one pair. There are zero solved groups.
- Collision pruning: Reviewed and applied. `stepGapBoxes.ts` tries the six frame axes, the centre line and nine cross products. A sufficient box bound avoids all triangle comparisons. Otherwise `measureSurfaceGap.ts` descends the two hierarchies. For a bent pair `proveBendingPassage.ts` first inflates the swept box, then asks up to six vertex-face and nine edge-edge questions per surviving triangle pair.
- Continuous clearance: Reviewed and applied. Fixed linear frames give linear relative drift. Subtracting directed translation intervals bounds the drift even under cancellation. With turns, the forward and backward walks add both angular travel bounds to relative centre travel. They subtract both placement allowances from the gap, round the traversed share down and round the remaining upper time up. The shared endpoint frames of the half-turn exchange no longer skip the walk.
- Contact and convergence: Reviewed and applied. Each direction allows 16 box and eight surface steps. A remaining interval is a possible meeting for the caller to inspect. A missing turn or an unbounded speed leaves the full interval open. No response solve is started.
- Approximation: Reviewed and applied. Bent vertices follow their chords. Rigid partners contribute their own rotation error and both ways contribute endpoint uncertainty. Unresolved face or edge passage retains the whole interval.
- Total cost: Reviewed. At most 32 box advances and 16 surface descents occur per rigid pair. A co-translating pair uses three relative component bounds and zero descents. The thin plate, turning rod, growing body, bent partner and co-moving cases in `AutoMoviePhysicsSurfaceGap.test.ts` predate the new bounds. The revised comparison with the half-turn exchange, allocation counts and consumer results are unverified.

[stepGapBoxes](../../src/internal/surface-gap/stepGapBoxes.ts) can reuse two frame buffers for axes and displacement. This removes a three-number array per box step and up to two nine-number arrays on rotating steps. [proveBendingPassage](../../src/internal/surface-gap/proveBendingPassage.ts) compares the outer swept boxes directly, avoiding two six-number arrays per pair. The revised bounds and work counts remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Consuming caller-prepared `IWay` handles (`a`, `b`) ensures per-surface turn and swept-bound preparation runs once across all partner pairs rather than per pair.

The walk keeps no global answers. `AutoMoviePhysicsSurfaceGap.test.ts` (`24/24`) verifies `checks a shared proof and a stationary way against fresh geometry after moves and undo` against fresh `meet(...)`.

Each call rebuilds its own interval from the two prepared ways and the current tolerance. The changed common-motion decision and the reversed walk still need a fresh comparison after edits and undo.

The shared [measureSurfaceGap](../../src/internal/surface-gap/measureSurfaceGap.ts) descent now uses world boxes and a projected triangle lower bound at each queried pose. Its scratch is released after each descent. Direction failure contributes zero step, so the possible meeting remains. No new interval or consumer run is recorded.

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.sinksNoDeeper

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: boolean certificate proving that two touching/rolling/sliding moving surfaces `a` and `b` sink no deeper into each other than `depth + tolerance` anywhere over `[0, 1]` via a fixed separating direction whose concave minimum over the interval is bounded at both ends minus rotation-arc sagitta and endpoint uncertainty, owned by Physics (`AutoMoviePhysicsSurfaceGap.sinksNoDeeper` delegating to `src/internal/surface-gap/proveShallowPassage.ts`).

The proof traces strictly to `a`, `b`, `depth`, and `tolerance`, serving any rolling ball, sliding box, or resting contact across unrelated callers with no subject-specific branches or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsSurfaceGap.test.ts` (`24/24`) passed (covering `proveShallowPassage.ts` singular/overflowed axis guards).

Plain summation at the allowance could round a required margin down or a supporting gap up. Physics must include both arcs and both endpoint errors before accepting a direction. The earlier results do not cover the current changes.

[proveShallowPassage](../../src/internal/surface-gap/proveShallowPassage.ts) previously tried the same plane repeatedly when frame axes agreed or reversed. An aligned pair needs three distinct directions in two orientations instead of nine in two. A bent support needs only referenced vertices and no rest-tree construction. The box-only and tilted cases in [the public suite](../../src/services/AutoMoviePhysicsSurfaceGap.test.ts) require comparison with repeated depth edits through [Render](../../../render/src/internal/inspection-identity/boundPairMeeting.ts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `proveShallowPassage.ts` rejects incompatible ways and stops on an unavailable arc. A change from an empty shape to a populated one cannot certify passage. An unchanged empty surface needs no support queries. A successful first box direction avoids vertex reads.
- Physical response: Reviewed and inapplicable. A projection certifies the supplied depth without correcting the motion or starting a simulation.
- Coupling: Reviewed and inapplicable. Each pair is checked independently. There are zero reaction groups.
- Collision pruning: Reviewed and applied. At most nine axes in two orientations reach the box comparisons. Only directions whose box range still straddles the threshold reach `measureLow`. It uses the rest tree for a rigid surface and connected vertices for a bent one.
- Continuous clearance: Reviewed and applied. A fixed direction gives a concave minimum for linear vertex paths. The lower sums of both supports must meet the threshold at both ends. The threshold rounds the sum of the two arc bounds and both endpoint errors upward and charges the permitted depth and tolerance once.
- Contact and convergence: Reviewed and applied. There is no iterative response or contact deletion. Each of at most 18 orientations must satisfy both endpoints after charging the two trajectory losses. Failure to find one returns false, keeping the pair for further inspection.
- Approximation: Reviewed and applied. An unbounded motion loss or failure of all candidate directions returns false. This result supplies no exclusion to the caller. A successful direction covers the whole span without interpolating a contact decision.
- Total cost: Reviewed. At most 18 oriented box questions can each require four extremal projections. A tree with no useful bound still visits all surviving vertices. The aligned support and allocation cases in `AutoMoviePhysicsSurfaceGap.test.ts` previously exercised zero vertex reads and zero new floating-point scratch arrays. The new arithmetic and its effect on fallback counts are unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reusing caller-prepared `IWay` handles (`arc()`, `unsure`, `slots`) and rest-frame `shape.form().tree` BVHs across partner calls avoids recomputing rotation arcs or rebuilding hierarchies per check.

No global result caches exist (`DIR_SCRATCH`, `OPEN_DIRS`, `RANGE_A`, `RANGE_B`, `BVH_STACK` are strictly synchronous call-local scratch arrays). `AutoMoviePhysicsSurfaceGap.test.ts` (`25/25`) verifies `checks shallow passage with a shared way against fresh geometry after edits and undo` across depth edits and restore against fresh ways.

The changed arc and threshold must still agree with fresh ways when the depth changes and is restored. The historical case did not run against these formulas.

The retained scratch space is module-scoped synchronous workspace. Retained results belong to the two ways. No matched allocation or edit and undo result covers this batch.

- satisfied: false
