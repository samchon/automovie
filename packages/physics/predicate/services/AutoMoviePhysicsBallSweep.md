# src/services/AutoMoviePhysicsBallSweep.ts#AutoMoviePhysicsBallSweep.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns preparing a straight-line conservative-advancement swept-ball clearance reader at one posed instant (`src/services/AutoMoviePhysicsBallSweep.ts#prepare`, delegating to `src/internal/clearance/prepareBallSweep.ts`). The returned `Reader` checks rigid link solids (via caller `AutoMoviePhysicsClearance.Reader`), static world-bounded obstacles, and deformable simplicial loose parts (2-corner cords, 3-corner sheets, 4-corner volumes), tracing every operation to `slack`, `distances`, `places`, `solids`, `loose`, and each `ILine`. It serves arbitrary valid scenes, exclusions, `ignoreEndTouch`, and length rescalings (`1/16, 1, 16`) without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsBallSweep.test.ts` passed (`13/13`).

The later sweep in `src/internal/clearance/prepareBallSweep.ts` read every endpoint before knowing whether a rigid obstacle already blocked the start. It then let a shallow endpoint excuse an earlier overlap with the same obstacle within the last two slack lengths. A folded sheet can present two different faces in that interval. Physics must restrict the exception to the declared endpoint for both rigid and loose inputs. The earlier run does not cover this change.

[prepare](../../src/services/AutoMoviePhysicsBallSweep.ts) reaches [prepareBallSweep](../../src/internal/clearance/prepareBallSweep.ts). The inflated probe gives one slack of protection only if interpolation and the travel bound account for rounding. A rounded length can retire the last obstacle before the declared endpoint. A rigid reading that straddles zero also cannot decide contact by its displayed distance. Keep both endpoints, withhold exclusions on ambiguous readings and use the original destination for the last sample. The [public cases](../../src/services/AutoMoviePhysicsBallSweep.test.ts) and affected consumers have no same-revision run or independent review for this batch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

An uncertain rigid reading can conceal a confirmed loose overlap at the same point. Physics must check remaining loose candidates before reporting uncertainty. A rounded intermediate centre can also be nearer than the declared line, so charge its error on the contact side as well as on advancement. A repeated probe on one posed loose part rebuilt the same radius grid for every line. Keep that grid’s two scalar results with the part and replace them when the radius changes. These paths have no observed result in this revision.

- Requested work: Reviewed and applied. `src/internal/clearance/prepareBallSweep.ts` first filters inactive bodies, exclusions, allowed identifiers and disjoint static boxes. No surviving pair means zero rigid reads. A rigid initial overlap returns before loose indexing. A stationary line has a single pose, including when the caller allows endpoint contact.
- Physical response: Reviewed and inapplicable. Film prescribes the segment at one instant. The reader advances along it without a response solve or simulation start.
- Coupling: Reviewed and inapplicable. The active obstacles constrain the same free prefix independently. No forces pass between them and no coupled group is solved.
- Collision pruning: Reviewed and applied. The line box expands by the probe radius and, for loose parts, the outward sum of both radii. `prepareLooseSweepObstacles.ts` tests node and face boxes before projection. The greatest downward-rounded axial gap bounds unsigned distance from below. The upper distance to the winning face bounds it from above, including inside a tetrahedron. Only a centre inside the root box needs `prepareTetrahedra.ts` membership queries. The opposite-vertex orientations identify shared interior faces. No winding traversal is required.
- Continuous clearance: Reviewed and applied to a moving probe against fixed geometry. The distance to a fixed obstacle can decrease at most by the probe's travel. Each retained obstacle supplies a downward-rounded expiry from its lower gap. A later sample reopens it by the next slack length. A strict expiry beyond the line retires it. The nominal probe includes the slack used for minimum steps. Only the sample at the declared destination may ignore a gap strictly between −2 slack and zero. A preceding overlap on the same solid or another fold remains a hit. The final step uses the destination coordinates directly.
- Contact and convergence: Reviewed and applied. The initial pose takes priority over later contacts. Simultaneous rigid contacts precede loose ones and equal depths keep declaration order. A missing rigid row stops the query instead of supplying an infinite gap. Failure to represent a positive step raises a range error. The returned hit leaves one slack length off the last step of the clear prefix. Round counts and prefix accuracy on the revised paths remain unmeasured.
- Approximation: Reviewed and applied. A rounded radius sum subtracted from a rounded square root could erase a negative loose gap. Geometry's `exactTriangleWitness` compares rational squared distances, including collapsed cord triangles. `roundSeparationGrid` subtracts both radii on the projection grid after choosing the interior sign. Its adjacent bounds decide strict endpoint admission. Rigid readings retain their directed bounds and exact projection when available.
- Total cost: Reviewed and applied. For S surviving rigid pairs and K loose candidates the old endpoint prepass added S rigid rows and up to K loose evaluations per enabled sweep. The new walk adds zero endpoint passes and no endpoint flag arrays. It still copies seven doubles per link once and retains one index per reached loose part. Exact projections add integer work for surviving faces. The earlier 13-case run predates these changes. The 8- and 16-obstacle pruning, line restoration and allocation controls in `AutoMoviePhysicsBallSweep.test.ts` need a matched run with Film's sight and camera consumers. No total saving is claimed.

[The sweep](../../src/internal/clearance/prepareBallSweep.ts) fills the active rigid slots without an intermediate line list. With S solids, L loose inputs and M sampled centres, at most S + L eligibility decisions are needed per line and at most M(S + L) active distance requests. A rigid start overlap consumes one batch and no loose index. The [loose walk](../../src/internal/clearance/prepareLooseSweepObstacles.ts) can visit all exposed faces in the worst case. With F faces, its binary hierarchy has at most 2F − 1 nodes. For V tetrahedra and Q reached cell visits, [membership](../../src/internal/clearance/prepareTetrahedra.ts) spends at most min(V, Q) orientation signs for the cells themselves instead of Q. This adds V bytes and one reusable six-number query box. Each visit still needs up to four point signs. No full allocation or timing comparison was run.

The normalized path uses an upper length and a lower clearance less the centre error. An exact axial displacement needs only the addition remainder. On other paths the allowance covers subtraction, division, scaling and addition on three components, including underflow. The final sample uses the authored coordinates. A hit at the origin always counts, even for zero travel. At a positive destination only a gap strictly above the negative two-slack limit can be excused. Rigid intervals crossing that limit or zero without a decisive projection return a conservative hit bracket with `undecided` if no confirmed overlap wins. An exact loose projection uses adjacent bounds. At a short final step the additional inflation can cover the remainder only when the lower reach covers the upper remaining length. The [public endpoint and restoration cases](../../src/services/AutoMoviePhysicsBallSweep.test.ts) cover both directions, the earlier crossing, enclosed foam and reordered lines. The zero-length exception, mixed uncertainty and the [Film adapter](../../../film/src/internal/staged/prepareCameraSweep.ts) have no same-revision execution.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[Film’s camera sweep](../../../film/src/internal/staged/prepareCameraSweep.ts) returns the Physics result directly. It requests the endpoint exception only for sight lines. The downstream Film return type exposes the hit bracket but does not declare the optional Physics uncertainty flag. Such a result still blocks passage. No Film consumer has been run against the new flag or the zero-travel rule.

Film's `prepareCameraSweep.ts` supplies one placed instant. Camera and sight lines vary the probe, exclusions and endpoint rule. `prepareBallSweep.ts` copies the transforms once, prepares active index and expiry scratch and retains the loose index by posed part. Each line builds its own filtered frontier and overwrites its live slots. `prepareLooseSweepObstacles.ts` keeps projection scratch with the immutable part and computes radius terms for the current probe. The endpoint prepass previously searched the final pose twice. The single walk leaves no endpoint flags for a later line. Dropping the reader releases the trees, buffers and pose copy. The earlier restoration case in `AutoMoviePhysicsBallSweep.test.ts` passed. The revised endpoint, alternating probe and restoration paths await execution and review.

For one posed obstacle [indexPart](../../src/internal/clearance/prepareLooseSweepObstacles.ts) keeps one exact radius sum and its unit. K consecutive eligible queries with the same probe need one radius grid instead of K. A changed radius replaces the entry while already returned closures hold their own two scalars. The obstacle identity is tied to one prepared instant. Different line bounds, exclusions and expiry slots are recalculated on each line. Measured rebuilds after edits and restored probes remain unknown.

- satisfied: false

# src/services/AutoMoviePhysicsBallSweep.ts#AutoMoviePhysicsBallSweep.readLooseCells

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns extracting undeformed simplicial cell topology and half-thickness radius from an `IAutoMovieRigLoose` declaration for swept-ball clearance (`src/services/AutoMoviePhysicsBallSweep.ts#readLooseCells`, delegating to `src/internal/clearance/readLooseSweepCells.ts`). It returns `null` for `joints`, refuses incomplete vertex tables (`loose.rest.length % 3 !== 0`) with `RangeError`, shares `triangles` (`radius = upperHalf(thickness)`) for `sheet`, shares `tetrahedra` (`radius = 0`) for `volume`, and builds consecutive edge index pairs (`radius = loose.radius`) for `cord`, tracing every field directly to `loose` with no subject-specific branches. Full unit file `src/services/AutoMoviePhysicsBallSweep.test.ts` passed (`13/13`).

[readLooseCells](../../src/services/AutoMoviePhysicsBallSweep.ts) reaches [readLooseSweepCells](../../src/internal/clearance/readLooseSweepCells.ts). The previous half-thickness claim omitted gradual underflow. Half of the smallest positive sheet thickness rounds to zero. Round the safety radius upward and retain the original connectivity. The [public cases](../../src/services/AutoMoviePhysicsBallSweep.test.ts) and affected consumers have no same-revision run or independent review for this batch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `readLooseSweepCells.ts` (`13/13` passed): `joints` returns `null` in O(1) (0 allocations), non-multiple-of-3 `loose.rest.length` throws `RangeError` before allocating any index buffer, `sheet` and `volume` share existing `Uint32Array` buffers by reference (0 copies), and `cord` guards `count < 2 ? 0 : ...` so a 1-vertex closed cord emits 0 segments instead of `[0, 0]`.
- Physical response: Reviewed and inapplicable; topology extraction with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; prepares simplicial input for `prepareBallSweep`.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied. Indices are exact. The safety radius uses the least representable upper half of the sheet thickness.
- Total cost: Reviewed and applied (`13/13` passed): O(1) and 0 buffer allocations for `joints`, `sheet`, and `volume` (`sheet.cells === triangles`, `volume.cells === tetrahedra`), and `O(count)` with exactly one `Uint32Array` of `2 * (closed ? n : n - 1)` entries for `cord` (guarded at `N = 8, 16`), beating unconditional index copying.

[upperHalf](../../src/internal/clearance/upperHalf.ts) doubles the computed half to detect a downward tie and moves to the next float only when needed. The outward excess is less than one spacing at the returned radius. No cell scan or new index table is needed to carry that bound into the [loose selection](../../src/internal/clearance/prepareLooseSweepObstacles.ts). The [topology cases](../../src/services/AutoMoviePhysicsBallSweep.test.ts) compare shared sheet and volume buffers and count one cord index allocation. They have no observed result here for odd subnormal thickness.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`readLooseCells` extracts cell topology directly from the declaration once before `prepareBallSweep` builds BVHs, sharing `loose.triangles` and `loose.tetrahedra` by reference with zero duplicate array creation and zero global caches. `src/services/AutoMoviePhysicsBallSweep.test.ts` (`13/13`) verifies `readLooseCells refuses partial vertices and restores cord topology with one index buffer` against fresh `structuredClone(cord)` and initial state at `N = 8, 16`.

Changing thickness re-evaluates one scalar. Replacing a triangle table changes the returned reference and requires a new posed obstacle. An edited cord changes its endpoint indices, so extraction constructs exactly two indices per declared segment. Verify a restored sheet against a fresh [readLooseCells](../../src/services/AutoMoviePhysicsBallSweep.ts) before relying on the revised rounding.

- satisfied: false
