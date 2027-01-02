# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.prove

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prove` forwards the caller's pair of placed surfaces and optional least distance to `src/internal/surface-gap/proveGap.ts#proveGap`. It returns a proof with conservatively proven gap and `nested` flag, or null when the surfaces come within the requested distance or no proof succeeds. Inputs are caller surfaces and distance; Physics owns the one-sided distance proof and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One surface with no triangle returns an infinite gap proof immediately; boxes in each surface's own frame are checked before any triangle pair, so separated boxes finish without world-corner work. An unbent surface reuses its local tree.
- Animation separation: Reviewed and applied. Surfaces are prescribed at one moment; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Each surface's tree is traversed in its own local frame using supplied placements; no carrier motion is re-simulated and no reaction group exists.
- Clearance pruning: Reviewed and applied. Box-tree descent prunes node pairs using outward-widened boxes in local frames; only surviving leaf triangle pairs materialize world corners and exact triangle distance. Rounding/vertex error widen exclusion bounds and no winding query is used.
- Continuous clearance: Reviewed and applied to the one-moment distance proof: the returned `gap` proves every point of both surfaces is at least that far (or up to errors where cheaper proof suffices), and `nested` tells containment for closed surfaces. It makes no interval claim over time; `boundMeeting` handles intervals.
- Geometric refinement: Reviewed and applied. Tree descent refines the closest pair by bounding boxes; the returned gap is the distance itself only where no cheaper bound suffices, and when no box can prove the requested least distance it returns null rather than claiming a gap.
- Approximation: Reviewed and applied. Box bounds include vertex error and binary64 rounding; the gap is conservative (never overestimates separation) and is exact up to stated vertex/rounding error where no cheaper proof stops. An unbounded/thin surface that cannot prove separation returns null.
- Total cost: Reviewed and applied. For two triangle trees, traversal visits only overlapping/widened node pairs and reads world corners only for surviving leaf pairs. Root-box separation is O(1); local trees are reused from shape/prepared surfaces instead of rebuilding per pair.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The proof owns only traversal scratch for one call and retains nothing; surfaces and shapes are caller-owned immutable placements. Repeated proofs over the same prepared surfaces reuse their local trees and topology without rebuild; an edited placement needs a fresh surface and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.holds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`holds` forwards a held proof (two surfaces plus prior proof) to `src/internal/surface-gap/holdsGap.ts#holdsGap`. It returns whether the surfaces at their new places are still known apart by at least the proven gap minus relative frame motion, while preserving the prior `nested` flag; a bent or replaced surface returns false. Inputs are caller held data; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The proof's prior gap and surface frames are compared against current placements; a shape/bend change returns false immediately; a relative displacement smaller than the proven gap succeeds without any triangle query.
- Animation separation: Reviewed and applied. The check reads new prescribed placements; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Both surfaces' documented frames are compared directly to their prior frames; common translation/rotation cancels to relative motion without re-simulating a carrier.
- Clearance pruning: Reviewed and applied. A held proof replaces the whole pair search when relative motion stays below the gap; no narrowphase or winding query runs. A failed hold excludes nothing and returns false.
- Continuous clearance: Reviewed and inapplicable to an interval: `holds` certifies only the current moment from the old gap and relative displacement, and makes no claim about motion between the two moments.
- Geometric refinement: Reviewed and inapplicable. No iterative refinement runs; the check is a direct displacement comparison against the prior proven gap.
- Approximation: Reviewed and applied. Relative displacement between frames is computed with outward bounds including surface error, and any bend/shape replacement or missing bound returns false (no assumed clearance). The gap remains the conservative prior proof value.
- Total cost: Reviewed and applied. O(1) frame comparison plus shape identity/flag checks; no triangle or box tree reads; returns immediately on unchanged/far placements or any invalidity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`holds` uses the caller's immutable proof/surfaces and keeps no new state; a returned true/false is pure for the supplied new placement. Failed geometries require fresh `prove`, and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.prepareWay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareWay` forwards a surface's start/end placements and optional straying bound to `src/internal/surface-gap/prepareGapWay.ts#prepareGapWay`. It returns an `IWay` carrying the prepared motion model (even turn/about box centre or bent vertex straight ways) and `unsure` error for any number of pair checks. Inputs are caller surfaces/straying; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The way's shared features (box centre motion, rotation axis/angle, vertex paths, straying/error) are computed once from the two endpoint placements and reused by all pairs; unchanged straight/bent motions avoid repeated decomposition.
- Animation separation: Reviewed and applied. Way data describes a prescribed start-to-end motion; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Motion is described in world space from caller-supplied surface frames; two ways are combined relatively in later proofs without re-simulating any carrier.
- Clearance pruning: Reviewed and inapplicable. No pair query occurs during way preparation; it only builds bounds/hierarchies to let later proofs prune.
- Continuous clearance: Reviewed and applied to motion description: an unbent surface turns evenly about one axis by the lesser angle while its box centre moves straight; a bent surface's vertices move straight individually. The returned `unsure` folds vertex error and rounding; a caller that knows different motion supplies `straying`, otherwise later proofs cover the stated way only.
- Geometric refinement: Reviewed and inapplicable. No root refinement runs in preparation.
- Approximation: Reviewed and applied. The way model is a deliberate interpolation between endpoint placements: rotation/box-centre or vertex-linear paths are stated explicitly and straying bounds deviation for other motions; missing straying is not silently assumed exact, and `unsure` conservatively widens bounds.
- Total cost: Reviewed and applied. O(vertices/triangles) one preparation of way data (trees reused from unbent shape where possible), independent of number of later pairs; bounds/straying metadata shared across all pair proofs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned way owns copies/prepared data from its two endpoint surfaces and straying; it does not mutate inputs. Later pair proofs read the way's immutable prepared bounds across arbitrary partners; no global cache exists, and an edited endpoint/straying needs a new way.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.boundMeeting

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`boundMeeting` forwards two ways and tolerance to `src/internal/surface-gap/boundGapMeeting.ts#boundGapMeeting`. It returns a time interval `[from,to]` in shares of the way in which the two surfaces may meet, or null when they are proven apart for the whole motion. Inputs are caller ways and tolerance; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. If relative motion stays below tolerance throughout, the result reuses endpoint relation without a gap search; static/far pairs from endpoint proofs return null or bounded interval directly. Endpoint crossing relation consulted only where needed.
- Animation separation: Reviewed and applied. Ways describe caller-supplied motion; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Both surfaces' supplied ways are compared as relative motion; no carrier trajectory is re-simulated. The interval is a property of the two ways as supplied.
- Clearance pruning: Reviewed and applied. Uses endpoint/way proven gaps and speed bounds; if the relative motion can close the proven gap, interval is narrowed from bounds before any finer query; `boundGapMeeting` uses conservative advancement, not dense sampling alone.
- Continuous clearance: Reviewed and applied. The returned interval is guaranteed to contain every possible meeting: gaps are proved at endpoints and advanced by gap over maximum closing speed (with rounding and straying/error included) to exclude times before/after. A surface with unbounded straying returns the whole interval unless proven apart; no false clear at endpoints only.
- Geometric refinement: Reviewed and applied. Advance time is computed by conservative-advancement steps; when a way bends (not rigid turn) the whole time remains possible, and an unsupported/boundless case returns the full interval rather than a narrow false proof. No discrete-only clearance claim.
- Approximation: Reviewed and applied. Rotation arcs and box-centre straight ways include chord/sag bounds and straying; all time bounds are widened outward. Missing straying disables exclusion of intermediate meeting; unbounded inputs remain conservative.
- Total cost: Reviewed and applied. O(1) bound arithmetic per pair after way preparation; no triangle query if endpoints/relative speed prove clear, and no sampling of intermediate times; work independent of time duration except logarithmic conservative steps where needed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both ways are caller-owned immutable prepared inputs; `boundMeeting` keeps only call-local temporaries and no state between calls. Repeated pairs reuse prepared way data without rebuilding; no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceGap.ts#AutoMoviePhysicsSurfaceGap.sinksNoDeeper

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sinksNoDeeper` forwards two ways, tolerance and admitted depth to `src/internal/surface-gap/proveShallowPassage.ts#proveShallowPassage`. It returns whether a separating direction proves that two touching surfaces never sink deeper than depth+tolerance over the prescribed ways (or straying-bounded motion). Inputs are caller ways/depth/tolerance; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A single direction separating at all times proves shallow passage with O(1) sampled/endpoint projections; no direction search past failing candidates if one proves; unbounded depth/straying return false.
- Animation separation: Reviewed and applied. The proof reads prescribed ways; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Relative frames are compared from the two ways without carrier replay; the bound depends only on supplied motions.
- Clearance pruning: Reviewed and applied. Candidate separating directions are tried with outward endpoint bounds; a direction that cannot prove at endpoints/interior is not used, and projected support extrema prune vertices/layers inside the proof.
- Continuous clearance: Reviewed and applied. Along a fixed direction, the room between surfaces is the minimum of one side's support minus the other's greatest support; for straight vertex ways this is concave/minimum over endpoints, and for even turns the arc sag/straying is subtracted. The chosen direction must part them everywhere but for the admitted depth and tolerance, so intermediate sinking is bounded.
- Geometric refinement: Reviewed and applied. The proof samples/queries candidate directions at endpoints and interior extrema via convex/concave bound; any fallback that cannot certify returns false rather than an approximate pass, and no unbounded refinement is claimed. Fixed directions are tried in deterministic order.
- Approximation: Reviewed and applied. Arc sag on an even turn is bounded analytically and subtracted; stated straying/error/rounding are subtracted and endpoints enclosed outward. If no direction proves within the depth+tolerance, false (one-sided proof) is returned.
- Total cost: Reviewed and applied. Each tried direction scans supports/vertices once using prepared way data, with early failure at first violating point; successful direction returns immediately. No per-time sampling loop; cost O(directions × vertices) per pair.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Uses immutable ways and caller depth/tolerance; all projection scratch belongs to one call and is released on return. Prepared way features are reused across directions/pairs; no global cache exists.

- satisfied: true
