# src/services/AutoMoviePhysicsClearanceReading.ts#AutoMoviePhysicsClearanceReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` returns the signed distance, its bounds, both witnesses and the direction for each ordered pair at one pose. Physics owns the pair rules and the distance of whole links, for separation and for containment. Geometry owns the separation of two convex cores, the triangle projections and the exact comparison of gaps.

[read](../../src/services/AutoMoviePhysicsClearanceReading.ts) calls [readClearances](../../src/internal/clearance/readClearances.ts). It checks the cutoff, the length of the places, the link numbers, empty links and the solids of each pair, and it reports every fault with its position. The remaining rows go to [readLinkDistance](../../src/internal/clearance/readLinkDistance.ts), which chooses the convex, surface, ground or containment reading by the kinds of the two solids. No branch names a subject.

Kinematics reads statements in `statement-measuring/readSolids.ts`, single observations in `motion-measuring/sourceSolids.ts` and touching sites in `mass-movement/findTouchPlane.ts`. In Physics, `free-flight/readGap.ts` and `loose-simulation/readGaps.ts` use it for the pairs that their own prepared readers do not hold.

This judgement follows from source. Focused checks covered the direct and prepared mesh queries. Independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A request without a usable pair returns before any reader exists. With a cutoff `readCutoffRows` tests the balls of each usable pair first and gathers only the links of the rows that remain. One close pair beside N separate far meshes therefore gathers none of the N meshes. Without a cutoff every usable pair is read in full, as the caller asks.
- Physical response: Reviewed and inapplicable. The caller gives the pose. No simulation starts.
- Coupling: Reviewed and inapplicable. Pairs do not act on each other, so there is no group to solve.
- Collision pruning: Reviewed and applied. P usable pairs with M that pass the ball test cost P ball tests and M narrow readings. A pair is skipped only when the outward lower bound of its balls reaches the gap plus the cutoff. `src/services/AutoMoviePhysicsClearanceReading.test.ts#prunes far pairs under near cutoff and skips unused validCache Maps at N=8 and 2N=16` requires no vertex read for the skipped pairs and more reads without the cutoff.
- Continuous clearance: Reviewed and inapplicable. One pose is asked. `AutoMoviePhysicsClearanceProof.prove` covers an interval.
- Contact and convergence: Reviewed and applied. The surface search ends after bounded rounds and reports an `undecided` warning when its tolerance is not met. A gap with a certified projection keeps its sign where both witnesses round to one point, which `#preserves a representable clearance when its world witnesses round together` checks.
- Approximation: Reviewed and applied. `near` and `far` enclose the true distance, and `exact` holds only within the excess of the prisms and four units of rounding. A cylinder is read through a prism that contains it after rounding: [cylinderPad](../../src/internal/clearance/cylinderPad.ts) widens the prism beyond the rounding of its corners, and [cylinderSpread](../../src/internal/clearance/cylinderSpread.ts) counts the whole excess. Containment and a ground of heights subtract their rounding allowance from the verdict, the balls of two surface trees give up 128 units of rounding, and a corner within its rounding of a rim keeps both signs. `#a drum is never read as further than it is` and `src/internal/clearance/proveClearance.test.ts#cylinder enclosure avoids overhang cancellation and strictly encloses the cylinder across scales` detect a prism that is too small.
- Total cost: Reviewed and applied. The request decides P faults and gathers each distinct solid list among the needed links once. Preparing for M rows costs one provisional record for each row, whose vectors become the final witnesses. The control that gathers all links for one near pair reads every solid of all P pairs. With a cutoff, a batch whose balls are all far builds no set of links, no reader and no workspace.

When a sphere and mesh pass the enclosing-ball test but fail the strict cutoff, [prepareClearanceReader](../../src/internal/clearance/prepareClearanceReader.ts) can now report the lower bound from unopened boxes. [The mesh reader](../../src/internal/clearance/readBallDistanceToSurface.ts) includes rejected faces in opened leaves and takes the minimum with the measured faces. The row keeps an infinite upper bound and `exact: false`. `src/internal/clearance/prepareBallSweep.test.ts#a rejected mesh bounds the gap without claiming a witness across contact and undo` passed for both orders, at the cutoff and one coordinate spacing to either side, before and after translation. Direct readings matched prepared readings, including after a penetration and an undo.

An unrestricted reading and one admitted by the cutoff both need a rounded distance. [readSolidDistance](../../src/internal/clearance/readSolidDistance.ts) asks Geometry to resolve a single convex pair without spread or enclosure. The proof can still use its interval. Compound links still resolve competing witnesses. In `src/services/AutoMoviePhysicsClearanceReading.test.ts#single convex readings keep the rounded gap and both bounds across a strict cutoff`, the two gaps 1 plus or minus 2^-54 m both round to 1 m. Only the smaller passes the strict limit of 1 m. Both orders passed. The pruning control observed no vertex coordinates for 8 and 16 distant boxes and visited every box without the cutoff.

[searchSurface](../../src/internal/clearance/searchSurface.ts) resolves the competing faces against the convex solid, including the witness of a breach. For containment a cut on a supporting plane gives the exact protrusion only if the solid can project back to that plane. The additional box walk rules out every other wall that might obstruct that projection. It uses the existing stack, skips coplanar and disjoint nodes and stops at the first possible obstruction. Otherwise [readSurfaceDistance](../../src/internal/clearance/readSurfaceDistance.ts) retains the depth search and its allowance. `src/internal/clearance/readSurfaceDistance.test.ts#a single wall proves containment depth until the box crosses a second wall` passed for one side, two perpendicular sides and the restored pose. The capsule gap and both box cut directions passed in the service tests.

For two meshes [searchSurfaces](../../src/internal/clearance/searchSurfaces.ts) prunes against the upper endpoint of the winning projection. Two candidates with that endpoint may still have different distances. `src/internal/clearance/searchSurfaces.test.ts#two mesh faces sharing both endpoints select the nearer projection in either order` passed in both link and face orders, including the residual at the cutoff.

Remaining unverified cases include a cutoff inside the allowance for a turned solid in a closed mesh and over a ground of heights, two turned surfaces exactly at the limit in both orders, a turned corner within its rounding of a rim, and an upright cylinder whose flat prism side touches a wall. Wall time and independent review remain unverified.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One pose justifies a direct reading. `read` takes the prepared trees and cores by reference, builds one workspace for the rows that need it and releases it on return. Links that share a solid list share its gathered form. A row that passed the ball test keeps those witnesses, so a later rejection repeats no ball test.

Equal rows in one direct reading are searched one by one. The production callers send none: `readSolids` numbers its different pairs first, `sourceSolids` pairs two lists of links once each, and `findTouchPlane` and `free-flight/readGap` send one pair. A key for each row would add work to these requests and save none. A caller with repeated rows or poses uses `AutoMoviePhysicsClearance.prepare`, which shares them.

A reading keeps its immutable projection and works out its residual once on demand. The reader retains no pose, reading or finding after the call. The earlier unrestricted sphere and box failure in `src/services/AutoMoviePhysicsClearanceReading.test.ts#preserves A->B->A and permutation parity across batched mixed pairs, pair reversal witness swap, and pruned far bounds` came from asking only for an interval. The focused rerun passed the repeated and permuted rows, both witnesses and the far bound. Independent review is outstanding.

- satisfied: true
