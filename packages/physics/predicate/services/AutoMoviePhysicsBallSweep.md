# src/services/AutoMoviePhysicsBallSweep.ts#AutoMoviePhysicsBallSweep.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepare](../../src/services/AutoMoviePhysicsBallSweep.ts) binds one posed instant and answers how far a ball can move along a straight line, through [prepareBallSweep](../../src/internal/clearance/prepareBallSweep.ts). The clearance of a swept shape belongs to Physics. The caller supplies the poses, the slack, a clearance reader over its solids and the posed cells of its cords, sheets and volumes. Film needs the answer for the camera's own ball and for lines of sight, through [its camera sweep](../../../film/src/internal/staged/prepareCameraSweep.ts). The operation has no branch for either.

A step finer than the spacing of the travel returns the certified prefix as an undecided hit that names the obstacle ending it. A nonpositive slack and a line longer than binary64 can state throw, because neither leaves a prefix to report. [pushPosition](../../../film/src/internal/camera/pushPosition.ts) gives no camera place when the origin itself is unresolved, and keeps the certified prefix of a later unresolved step.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Exclusions, absent bodies, allowed names and disjoint static boxes leave before any reading. A rigid overlap at the origin costs one batch and no loose index. A line without travel reads one pose.
- Physical response: Reviewed and applied. Film supplies the two endpoints and the posed obstacles. `src/internal/clearance/prepareBallSweep.ts` evaluates the straight segment directly at each required travel, using the supplied destination for the last sample. It starts zero simulations. The unknown is the first possible obstruction along the line. The reader samples gaps and certifies intervening travel instead of inferring clearance from the two endpoints.
- Coupling: Reviewed and inapplicable. Obstacles limit the same prefix independently, so there are no groups.
- Collision pruning: Reviewed and applied. The first reading of a solid at a pose stops at the slack. The line's box, widened by both radii, prunes the boxes of a [loose part](../../src/internal/clearance/prepareLooseSweepObstacles.ts). Only a centre inside the root box asks whether a tetrahedron holds it. No winding test runs.
- Continuous clearance: Reviewed and applied. A gap falls by at most the travel, so each reading proves its obstacle clear for that long. A convex solid allows more. Its gap is a convex function along a line, so past the later of two samples it falls no faster than between them. [boundConvexTravel](../../src/internal/clearance/boundConvexTravel.ts) takes the upper bound at the earlier sample and the lower one at the later, both widened by the error of the place, and rounds its result down.
- Contact and convergence: Reviewed and applied. Overlap at the origin comes first, then confirmed rigid contact, confirmed loose contact and uncertainty. Equal depths keep the declared order. Each step advances by at least the slack less the error of the place, or the sweep ends undecided. With end contact allowed, a gap strictly above −2 slack at the declared end can be excused. A shallow approach to a support can also enter its inflation before the last step.
- Approximation: Reviewed and applied. An axial line needs only the remainder of one sum, and any other line an allowance for four roundings on three components. Loose gaps compare exact rational projections. Rigid ones keep their directed bounds.
- Total cost: Reviewed and applied, by source count of readings. A line of length L with slack s and place error e < s has at most about 1 + L / (s − e) poses, also when a gap falls and rises again. Two causes made the former sweep reach that bound where it need not.
  - A convex solid grazed below the slack is read twice. Its second sample retires it when the gap has not fallen, or places the next reading at the contact when it falls evenly.
  - [The mesh search](../../src/internal/clearance/readBallDistanceToSurface.ts) takes the least lower bound from the boxes of skipped nodes and faces. It subtracts the radius downward and includes the nearest measured face. For one ball and one mesh, [the pair reader](../../src/internal/clearance/prepareClearanceReader.ts) returns this bound when it improves the cutoff. The sweep uses it after subtracting the placement error. A bound d above the slack throughout one line takes about L / (d − e) + 2 readings against L / s by the slack.

The second reading, called wide below, follows three rules.

- It needs more than two slacks of line ahead. Over less it could save no more than the one reading that it costs.
- One that finds at least three slacks pays for itself in readings. The solid is not due again for two slacks of travel, and steps by the slack would have read it in between.
- One that finds less lets the solid wait until the travel from the origin has doubled. So at most about 2 + log₂(L / s) of them fail to pay on one line, whatever the shape.

The control reads each such solid once per slack. Past one solid the sweep therefore makes at most that many readings and the few that fail to pay. The wait resets with each line and allocates nothing.

`src/internal/clearance/prepareBallSweep.test.ts#limits tree visits and face projections past the slack for %s` compares a generated valley, room shell and rounded block at three resolutions for a sight line and camera ball. The control keeps enclosing-ball rejections and discards the extra mesh bound. On 216 diagonals the earlier second searches alone visited 221,508 nodes and projected 57,418 faces. They put 52 lines over the limit. With the bound, all 216 answers matched at 530,717 node visits against 2,755,202 for the control. Both made zero projections. The measured totals cover the diagonals only. The same checks passed on 216 axial lines. Both sets required zero second searches. `src/internal/clearance/prepareBallSweep.test.ts#the observer counts a projected face when the probe cuts the floor` confirmed that crossing the floor makes both counters positive. Costs for other meshes and for readers returning only the cutoff remain shape dependent.

Film declares convexity for a link of one solid that is neither a mesh nor a terrain. An undeclared solid keeps the bound by travel. The static box must also contain the destination after outward expansion by the inflated radius before the reader asks for an end support. A miss costs zero extra endpoint readings and leaves the solid eligible for ordinary crossing tests.

For an allowed end touch, `src/internal/clearance/prepareBallSweep.ts` requires a static convex obstacle and a separating box face before excusing any earlier overlap. On that axis the origin clears the inflated box strictly and the destination clears the box expanded by the uninflated radius, including equality. Rounding the radius and the expansion outward retains separation along the open segment by linear interpolation. The negative gap of the inflated ball occupies one interval by convexity. A directed gap strictly between −2 slack and zero at the destination places that interval at the end. A separate graze, intervening crossing, uncertain end or zero travel gets no such exemption.

The first rigid batch still decides an initial overlap. Otherwise one extra batch reads only possible supports at the destination, once per candidate. It removes confirmed supports before wider readings and restores the current pose for the other pairs. This costs two retained row lists and at most one additional reading per candidate per line. `src/services/AutoMoviePhysicsBallSweep.test.ts#uses the original endpoint without masking an earlier crossing (%i)` covers both directions, a crossing and an initial overlap. The shallow static case is the reported failure in `packages/film/src/internal/inspection/inspectSample.test.ts#a thing of the environment hides by its own id, but not what stands on it`. Its sight ends at y = −0.5 with 0.0025 metres of inflation. This revision has no execution result for that case or the raised and intervening blockers.

`src/services/AutoMoviePhysicsBallSweep.test.ts#a line inside the enclosing ball of a mesh is read by its gap and not by the slack` compares two open floors, an open room, a closed slab and a level terrain with a control that answers every wide question at the slack. It would detect a sweep that creeps by the slack, a changed answer and a bracket that misses the crossing. `src/services/AutoMoviePhysicsBallSweep.test.ts#a line that stays beside a mesh repeats few readings past the slack` would detect a wide reading at every pose, or one with only two slacks left.

`src/services/AutoMoviePhysicsBallSweep.test.ts#ball sweep prunes non-grazing dynamic solids via 1-Lipschitz safeUntil bounds (C2)` and `src/services/AutoMoviePhysicsBallSweep.test.ts#compacts permanently cleared obstacles out of expiry scans at N and 2N while preserving exact cutoffs and ties (#8131)` graze a wall without declaring it convex and expect more than 200 readings. They would detect a cleared solid that is still read, and they stand as the control for the convex bound. `src/services/AutoMoviePhysicsBallSweep.test.ts#prepareLooseSweepObstacles prunes distant triangles via BVH and matches exact closest distance` would detect a box tree that loses the nearest triangle.

These cases stand in `src/services/AutoMoviePhysicsBallSweep.test.ts` too:

- `src/services/AutoMoviePhysicsBallSweep.test.ts#a declared convex wall grazed below the slack is read as often on a line of twice the length` would detect a convex solid that is read once per slack, and an answer that differs from that of the undeclared one.
- `src/services/AutoMoviePhysicsBallSweep.test.ts#a line that meets a declared convex solid brackets the exact contact` would detect a convex bound that lets the ball step past the contact, on an even descent and beside a ball.
- `src/services/AutoMoviePhysicsBallSweep.test.ts#a slack finer than the spacing of the travel names the obstacle that ends the free part` would detect a throw, or the name of a farther obstacle.
- `src/services/AutoMoviePhysicsBallSweep.test.ts#a touch excused at the end counts on a line without travel` would detect an overlap excused at the origin.
- `src/services/AutoMoviePhysicsBallSweep.test.ts#a certain overlap with a loose part comes before an unresolved solid` would detect uncertainty that hides a confirmed overlap.
- `src/services/AutoMoviePhysicsBallSweep.test.ts#the gap to a folded sheet is the least of the gaps to its triangles` would detect a triangle that the tree skips.

Earlier focused runs passed the convex, mesh, spacing, touch, overlap, folded sheet and both wall cases, including the original limits on readings. They predate the supporting-plane change. Neither execution nor independent review establishes its result.

The status rests on source. The bound on readings follows from the inputs, and steps by the slack exceed it once L / s is larger.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The status rests on source. No independent review covers this revision. One instant copies its poses once and owns the scratch for active solids, their expiry, their latest sample, their wait for a wide reading and the pair and row indices of possible supports. Each line resets the samples, waits and support lists, so no bound passes from one line to the next.

Which loose part a line needs is known only with the line. A part is therefore indexed when a line first includes it, and that index serves every later line of the instant. A new instant has new points and a new index. The index keeps the sum of its radii for the last probe and hands it by value to each query, so an alternating probe cannot change an earlier answer. The clearance reader over the solids was prepared once for the whole motion by [prepareCameraLinks](../../../film/src/internal/staged/prepareCameraLinks.ts).

Film places the bodies of an instant once for all lines of a check. A static solid whose moving body has taken over is marked inactive there once. Before, every line merged the caller's allowed names with the replaced ones into a new set. Dropping the reader releases everything.

`src/services/AutoMoviePhysicsBallSweep.test.ts#a prepared sweep reads loose cells only on the first included line` would detect a repeated index. `src/services/AutoMoviePhysicsBallSweep.test.ts#swept ball restores the hit after seeking to an unrelated line` would detect state that passes between lines, and `src/services/AutoMoviePhysicsBallSweep.test.ts#a line past a declared convex solid leaves no sample for the next one` a kept convex sample, which would clear a line into the solid. `src/services/AutoMoviePhysicsBallSweep.test.ts#prepareBallSweep reuses scratch buffers and keeps distances on the selection fast path at N=8 and 2N=16` would detect new arrays per line. `packages/film/src/internal/staged/prepareCameraSweep.test.ts#the bodies are placed once for all lines of an instant` would detect a placement per line. `src/services/AutoMoviePhysicsBallSweep.test.ts#probes of two radii that take turns at one loose part each keep their own gap` would detect a radius that passes between probes. `packages/film/src/internal/staged/prepareCameraSweep.test.ts#a thing that stands still is in the way until the body that replaces it takes over` would detect a static solid kept or dropped on the wrong side of its last second. Focused runs passed the index, seek and scratch controls. Earlier runs passed the convex sample, the turns of two probes and both Film cases.

- satisfied: true

# src/services/AutoMoviePhysicsBallSweep.ts#AutoMoviePhysicsBallSweep.readLooseCells

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[readLooseCells](../../src/services/AutoMoviePhysicsBallSweep.ts) gives the cells and the radius with which a declared loose part enters a sweep, through [readLooseSweepCells](../../src/internal/clearance/readLooseSweepCells.ts). [prepareCameraLinks](../../../film/src/internal/staged/prepareCameraLinks.ts) needs them so that loose parts stop a camera. A sheet brings its triangles and half its thickness, a volume its tetrahedra and no radius, and a cord its segments and its own radius. A chain of joints has no points and gives null. A rest table with a partial point throws. The branches are kinds of matter and no subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. Joints return at once. A partial point throws before an index exists. A cord of one point has no segment.
- Physical response: Reviewed and inapplicable. Reading topology starts no simulation.
- Coupling: Reviewed and inapplicable. One part is read alone.
- Collision pruning: Reviewed and inapplicable. No pair is compared here.
- Continuous clearance: Reviewed and inapplicable. The sweep uses the cells later at posed points.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. Half of the smallest thickness would round to zero. [upperHalf](../../src/internal/clearance/upperHalf.ts) rounds up, by less than one spacing.
- Total cost: Reviewed and applied by source count. A sheet and a volume of any size return their own index buffers without a copy, where a copy would read every index. A cord of n points creates one buffer with two indices per segment.

`src/services/AutoMoviePhysicsBallSweep.test.ts#readLooseCells shares sheet/volume buffers, handles closed cords and returns null for joints` would detect a copied buffer, a cord left open or the least thickness rounded to none. `src/services/AutoMoviePhysicsBallSweep.test.ts#readLooseCells refuses partial vertices and restores cord topology with one index buffer` would detect an accepted partial point. Both passed in focused local runs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Film reads each part once when it prepares its camera links and reuses the cells at every instant. After a tear or cut the posed body brings its own cells, which take the place of these. Nothing is kept between calls and the answer follows from the declaration alone, so a changed part and the part restored after it get what a fresh reading gives. The focused cord test passed the edit and undo comparison.

- satisfied: true
