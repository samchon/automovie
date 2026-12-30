# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns preparing a caller-scoped dynamic AABB tree (`AutoMoviePhysicsBoxTree.prepare` in `src/services/AutoMoviePhysicsBoxTree.ts`, delegating to `src/internal/surface-crossing/prepareBoxTree.ts`, modeled on Bullet's fat-leaf dynamic BVH) for broadphase overlap tracking of moving boxes across simulation and clearance steps. `prepare()` returns an empty `ITree` (`{ put, drop, visit }`) owning its own `IDynamicAabbTree`, `held` map, reusable traversal `stack`, and 6-double `nextScratch`, serving arbitrary moving and stationary box sets across scales (`0.001, 1, 1000`) without subject-specific branches. Full unit suites `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8` after the change to `prepareBoxTree.ts`) and `src/internal/surface-crossing/dynamicAabbTree.test.ts` (`5/5` in the CI engine suite) passed.

The service in `src/services/AutoMoviePhysicsBoxTree.ts` supplies broadphase candidates to `prepareSurfaceCrossing.ts`. Tree membership and exact touching comparisons are independent of part labels and allowances. The reported outcomes do not cover the current changes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; initializes an empty tree, empty `held` map, reusable traversal `stack`, and single `Float64Array(6)` scratch in O(1) with 0 tree nodes allocated before the first `put` (`src/services/AutoMoviePhysicsBoxTree.test.ts` `8/8` passed).
- Physical response: Reviewed and inapplicable; broadphase spatial index with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and applied; establishes the dynamic BVH that prunes disjoint subtrees on `visit`.
- Continuous clearance: Reviewed and inapplicable; prepares the box-overlap index used by dynamic broadphase steps.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; fat-leaf AABBs conservatively enclose exact boxes while leaves decide overlap by `exactBox`.
- Total cost: Reviewed and applied; O(1) setup (`1` `Float64Array(6)` scratch plus empty tree/map/stack, released when caller drops `ITree`) with zero upfront fixed-capacity pools (`AutoMoviePhysicsBoxTree.test.ts` `8/8` passed guarding 0 `Float64Array` allocations on `put`/`visit`/`drop` at `N = 8, 16`, plus `dynamicAabbTree.test.ts` `5/5` in CI).

`placeCrossingLeaf.ts` previously filled two module-wide scratch boxes even for a retained leaf. A tree now creates one update record on its first changed leaf, with no record at all for insertion-only use. Repeated `visit` calls do not prepare it. Setup, retained bytes and peak storage across concurrent trees have no matched measurement.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` allocates one caller-scoped dynamic AABB tree, `held` map, traversal `stack`, and `nextScratch` once before any `put`, `visit`, or `drop` call so updates reuse per-part `Float64Array(6)` buffers and visits reuse `stack` without rebuilding the tree. Zero global caches are used, and `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8`) verifies `matches a fresh tree after moving, dropping and restoring the same leaf` and `reads six query coordinates once across 8/16 overlapping leaves`.

The update record in `IDynamicAabbTree.ts` belongs to the tree. Its six scalar fields are overwritten on each move before any read. No callback sees it. The earlier edit and restore cases still require a same-revision run and independent review.

- satisfied: false

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.put

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns inserting or updating a part's exact 6-number axis-aligned box in an `ITree` (`src/internal/surface-crossing/prepareBoxTree.ts` lines 16-50). It copies `box[0..5]` defensively so caller mutations cannot corrupt stored bounds, inserts a new fat leaf via `placeCrossingLeaf` on first sight, or updates the existing leaf in place (keeping the leaf in place when the moved box stays within its fat margin), serving arbitrary part IDs and scales (`0.001..1000`) without subject-specific branches. Full unit suites `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8`) and `src/internal/surface-crossing/dynamicAabbTree.test.ts` (`5/5` in CI) passed.

`prepareBoxTree.ts` rejects an inverted box before reading or changing its stored leaf. An identical replacement preserves the earlier exact copy, so an unrelated change to the caller's array cannot move the stored leaf. Existing results predate this change.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One map lookup and six corner reads identify a stationary leaf. With no change there are no scratch writes or reinsertion attempts. A changed box exchanges its owned six-double array with the tree's spare after the update.
- Physical response: Reviewed and inapplicable; broadphase update with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and applied; maintains conservative fat-leaf AABBs along ancestors so `visit` prunes disjoint subtrees soundly while exact leaf checks prevent false positives.
- Continuous clearance: Reviewed and inapplicable; updates per-step AABBs.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact binary64 box corners stored without rounding, refusing inverted or `NaN` corners (`!(b0 <= b3 && b1 <= b4 && b2 <= b5)`) with `RangeError` in `prepareBoxTree.ts` (`AutoMoviePhysicsBoxTree.test.ts` `9/9` passed) and matching all-pairs brute force across 12 dynamic steps x 40 boxes x 3 scales (`0.001, 1, 1000`).
- Total cost: Reviewed and applied. `updateDynamicAabbLeaf.ts` checks containment before projecting the next two steps. For M contained moves the previous version computed 6M predicted faces. The new version computes zero and uses one six-field record per updated tree. E escapes require 6E predictions and at most E removal and insertion paths, each bounded by the tree height. The 8 and 16 leaf controls in `dynamicAabbTree.test.ts` previously passed 6/6. They did not count these new arithmetic or allocation paths.

For a leaf unbounded on x and moving on y, extrapolation previously subtracted identical infinite x faces. NaN then contaminated the parent union. Project only a face that actually moved outward in [updateDynamicAabbLeaf](../../src/internal/surface-crossing/updateDynamicAabbLeaf.ts).

A repeated infinite endpoint has zero motion. `extend` skips matching endpoints before extrapolating so an unbounded face cannot inject NaN into its ancestors. An identical box skips insertion and an escaping box alone needs a new prediction.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`ITree.put` reuses the dynamic AABB tree, existing leaf nodes (while inside fat margins), and per-part `Float64Array(6)` exact-box buffers across steps via `nextScratch` pointer swapping with zero tree rebuilds and zero `Float64Array` allocations. No global cache is used, and `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8`) verifies `matches a fresh tree after moving, dropping and restoring the same leaf` across `x = 0, 4, null, 0` (including mutating the caller box array afterward).

`placeCrossingLeaf.ts` passes the last exact box to `updateDynamicAabbLeaf.ts`. Each face extends by twice its last outward displacement only when a leaf escapes. A contraction still replaces the exact box even when the ancestor bounds stay valid. Fresh-tree agreement after an escape, contraction and undo is unverified on this revision.

- satisfied: false

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.drop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns removing a part's leaf from an `ITree` (`src/internal/surface-crossing/prepareBoxTree.ts` lines 51-56), returning immediately if absent and otherwise calling `removeDynamicAabbLeaf` and deleting `part` from `held`. It serves arbitrary part IDs and idempotent repeated drops without subject-specific branches. Full unit suites `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8`) and `src/internal/surface-crossing/dynamicAabbTree.test.ts` (`5/5` in CI) passed.

A removal must also make its ID immediately available for a new unrelated box. The stale padded leaf is detached by `removeDynamicAabbLeaf.ts`. Earlier tests do not cover this revision's movement path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; absent parts exit in O(1) hash lookup with 0 tree mutations, and present parts unlink one leaf and refit only its ancestor chain (`O(log N)`) with 0 `Float64Array` allocations (`8/8` passed).
- Physical response: Reviewed and inapplicable; 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and applied; tightens ancestor AABBs on leaf removal so dropped parts never bloat future broadphase queries.
- Continuous clearance: Reviewed and inapplicable; broadphase leaf removal.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and inapplicable; exact ancestor AABB union refit and exact parity with brute-force `boxes` map across 12 steps.
- Total cost: Reviewed and applied. A missing ID touches one map slot. A present ID removes a leaf and at most one internal node, then visits at most h ancestors at height h. Rebuilding would reinsert the remaining N − 1 leaves. `AutoMoviePhysicsBoxTree.test.ts` observes typed array allocations, which do not establish all JS allocations. No matched full cost run covers the new leaf updates.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`ITree.drop` removes only the dropped leaf and refits its ancestor bounds in place without rebuilding unrelated subtrees, keeping remaining leaves and `Float64Array(6)` buffers intact. No global cache is used, and `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8`) verifies `matches a fresh tree after moving, dropping and restoring the same leaf`.

Removal leaves the shared spare and the update record available to other leaves. The removed leaf cannot be reached from the tree, map or a completed visit. Dropping and restoring a moved leaf needs fresh comparison on the changed tree.

- satisfied: false

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.visit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns querying an `ITree` for all stored parts whose exact boxes overlap or touch query `box` (`src/internal/surface-crossing/prepareBoxTree.ts` lines 57-94), pruning disjoint internal AABBs via iterative DFS and invoking `visit(node.proxyId)` only when cached `minX..maxZ` overlap `node.exactBox`. It supports touching faces, arbitrary scales, nested re-entrant `visit` calls, and early exceptions without subject-specific branches. Full unit suites `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8`) and `src/internal/surface-crossing/dynamicAabbTree.test.ts` (`5/5` in CI) passed.

`prepareBoxTree.ts` snapshots the six query values before visiting a nonempty tree. A nested visit starts beyond its caller's stack and `finally` releases each frame, including after a callback throws. The historical nested-hit and early-exit controls predate the new leaf update.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareBoxTree.ts` (`8/8` passed): empty tree (`root === null`) returns immediately with 0 visits, disjoint subtrees are pruned before leaves, leaf exact checks compare cached `minX..maxZ` locals directly against `node.exactBox!` without re-reading `box[0..5]`, and reusable `stack` with saved `base` plus `finally { stack.length = base; }` allocates 0 arrays while keeping nested visits and exceptions isolated. Note `visit` documents arbitrary traversal order, so callers needing declared order sort results.
- Physical response: Reviewed and inapplicable; broadphase query with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and applied. One disjoint root costs one node visit and zero exact leaf comparisons. A hit descends only children of overlapping ancestors. One exact inclusive six-face check per surviving leaf excludes padding-only matches. No narrowphase or winding calls are made by the tree.
- Continuous clearance: Reviewed and inapplicable; single-query AABB overlap visit.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; conservative fat-leaf AABBs never miss true overlaps, and exact leaf boxes decide every callback invocation.
- Total cost: Reviewed and applied. A query visits V ≤ 2N − 1 nodes for N positive leaves and calls the callback for k exact hits. All N padded leaves can overlap even with k = 0. No universal logarithmic bound follows from height balancing. For a disjoint root V = 1 while a linear control reads N boxes. Query coordinates are read six times in total for a nonempty tree instead of up to 6N. Stack storage depends on height and nesting. Work and allocation results for the revised tree remain unverified.

The absence sentinel has reversed bounds. The overlap inequalities against an unbounded leaf alone accept that sentinel. Reject an empty query before pushing the root. The historical visit results do not cover this case.

`prepareBoxTree` rejects an empty query before traversal, including a single reversed axis that could otherwise straddle both sides of a large node. Equality on an axis remains admissible.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`ITree.visit` reuses the dynamic AABB tree and closure `stack` (restored to `base` in `finally` for safe re-entrancy and exception recovery without retaining stale node pointers) with zero tree rebuilds and zero allocations. No global cache is used, and `src/services/AutoMoviePhysicsBoxTree.test.ts` (`8/8`) verifies `matches a fresh tree after moving, dropping and restoring the same leaf` and `reads six query coordinates once across 8/16 overlapping leaves` (`reads === 6`).

No visit writes a leaf, so another visit can see a different query without rebuilding the hierarchy. The public nested miss, nested exception, restored leaf and six-read cases need a full run after the change to predicted faces.

- satisfied: false
