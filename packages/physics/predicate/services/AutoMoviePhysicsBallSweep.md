# src/services/AutoMoviePhysicsBallSweep.ts#AutoMoviePhysicsBallSweep.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the caller's slack, prepared clearance reader, link places, rigid/static solids and posed loose obstacles to `src/internal/clearance/prepareBallSweep.ts#prepareBallSweep` and returns a straight-line swept-ball reader. Each line supplies from/to, probe link/radius/pair offset, optional excluded bodies, allowed obstacle identifiers and end-touch policy. Physics owns swept-ball clearance; the caller supplies the instant, poses, obstacles and clearance pairs. No branch names a subject.

The operation evaluates one posed instant and the supplied straight lines; it constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Exclusions, absent bodies, empty allowed sets, disjoint static boxes and rigid origin overlaps leave before loose queries; a line without travel reads one pose; a convex overlap at the origin costs one batch and no loose index.
- Animation separation: Reviewed and applied. The reader follows caller-supplied endpoints and posed obstacle arrays; no dynamics simulation starts, no authored pose is overridden, and the supplied places and line inputs are not mutated on success or failure.
- Relative-frame coupling: Reviewed and inapplicable. Obstacles are posed at the caller's one instant and limit the same line prefix independently; no carrier frame is re-simulated and no reaction group is formed.
- Clearance pruning: Reviewed and applied. The line box widened by both radii prunes static boxes and loose-part boxes before narrowphase; `src/internal/clearance/prepareLooseSweepObstacles.ts#prepareLooseSweepObstacles` indexes loose cells once per included part. A centre inside a root box is checked against its tetrahedron; no winding query runs. Static and convex obstacles are skipped once an outward bound keeps them beyond the slack.
- Continuous clearance: Reviewed and applied. A gap falls by at most travel, so each sample certifies the ball clear for at least the slack less placement error; a convex solid's gap along a line is convex, so `src/internal/clearance/boundConvexTravel.ts#boundConvexTravel` bounds the rest of the line from two samples with outward rounding. An unresolved span or too-fine spacing returns the certified prefix as undecided rather than certifying beyond it.
- Geometric refinement: Reviewed and applied. Each step advances by at least the slack minus placement error; a shallow approach to a convex support is bracketed by its bounds, and steps stop with an undecided hit when spacing is finer than the slack or the obstacle cannot be certified. Equal depths keep declaration order; confirmed rigid or loose contact precedes unresolved candidates.
- Approximation: Reviewed and applied. Box checks use outward-rounded bounds; linear travel allowance uses decomposition of the straight line, and loose gaps compare exact rational projections when available while rigid gaps use directed bounds. A convex end-support exemption requires separating static bounds and convexity, otherwise no allowance is applied.
- Total cost: Reviewed and applied by source count. A line of length L with slack s and placement error e < s takes about 1 + L/(s-e) pose readings; the wide-reading rule skips re-reading a convex solid for up to two slacks, and a mesh search returns the lower bound from skipped boxes and rejected faces to lengthen steps. Each line resets per-line samples, waits and support rows; loose-part indexing is shared across lines of the instant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareBallSweep` copies the instant's poses and owns the request-scoped arrays for active solids, expiry, last sample, wide-reading wait and possible support rows; each line resets those per-line fields so no bound crosses between lines. The pose and clearance reader are supplied by the caller; loose-part indices are created lazily for the first line that includes a part and reused by later lines of the same instant, and dropping the reader releases everything. No global cache exists and an edited or restored line sees only the instant's supplied poses.

- satisfied: true

# src/services/AutoMoviePhysicsBallSweep.ts#AutoMoviePhysicsBallSweep.readLooseCells

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`readLooseCells` forwards the declared loose part to `src/internal/clearance/readLooseSweepCells.ts#readLooseSweepCells` and returns the cell corner count, index cells and half-thickness/radius, or null for a joint topology. Physics owns how each kind of loose matter enters a sweep: a sheet returns its triangles and half its smallest thickness, a volume its tetrahedra and zero radius, a cord its segments and its own radius. Inputs come from the declared part; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Joints return null immediately; a partial point list throws before an index is created; a one-point cord yields no segment; sheet and volume return their existing index buffer without copying.
- Animation separation: Reviewed and applied. Reading topology starts no dynamics simulation, overrides no pose and mutates no supplied curve, timing or attachment.
- Relative-frame coupling: Reviewed and inapplicable. One declared part is read alone with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pair is compared here; the sweep uses the returned cells later.
- Continuous clearance: Reviewed and inapplicable. No interval is evaluated.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Half of the smallest thickness is rounded outward by `src/internal/clearance/upperHalf.ts#upperHalf` so a positive thickness cannot become a zero radius; no other fitting occurs.
- Total cost: Reviewed and applied by source count. A sheet and a volume return their declared index buffers by reference; a cord of n points allocates one index buffer with two indices per segment; joints and one-point cords allocate none.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`readLooseCells` keeps no state between calls; the answer follows from the declaration alone, so an edited part and a restored part yield fresh results. Shared index buffers remain those of the caller's declaration, and no cache is prepared.

- satisfied: true
