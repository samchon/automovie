# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/surface-crossing/prepareBoxTree.ts#prepareBoxTree` and returns a mutable box tree with `put`, `drop` and `visit` for caller-numbered boxes. Boxes are six numbers (least and greatest corner); each tree belongs to one caller. Physics owns the dynamic box hierarchy used by moving-box queries; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Creating a tree stores no box and allocates only its request-scoped structures; a rest box costs nothing on `put`, while a steadily moving box keeps its leaf for several steps by design.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated; the tree only stores and queries caller-supplied boxes.
- Relative-frame coupling: Reviewed and inapplicable. Each tree is independent and caller-owned; no frame coupling or attachment interval is represented.
- Clearance pruning: Reviewed and applied. `visit` returns exactly boxes meeting the query box including touching boxes, using the stored boxes as last put in; broadphase visits are bounded by the internal tree shape and no narrowphase or winding is performed.
- Continuous clearance: Reviewed and inapplicable. The tree stores instantaneous boxes and asserts no interval clearance.
- Geometric refinement: Reviewed and inapplicable. No root finding or bisection runs; box insertion uses tree rotation/balancing in `prepareBoxTree` and leaf updates preserve containment or refit.
- Approximation: Reviewed and applied. Box comparisons use the exact six supplied coordinates; no bounds are fabricated and touching counts as meeting.
- Total cost: Reviewed and applied. A rest box causes no tree movement; a moved box updates one leaf and tree balancing in O(log n) expected work; `visit` traverses only branches overlapping the query box. No global cache exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Tree nodes and scratch belong to the returned `ITree`; edits through `put`/`drop` update only that tree, and a fresh `prepare` starts empty with no retained history. No module-level state exists, and the caller releases the tree on dropping it.

- satisfied: true

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.put

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`put` inserts a box under the caller's part number or moves the existing leaf for that number. The six coordinates are copied, so later changes to the caller's array do not move the stored box. An inverted box (any least corner greater than its greatest corner) throws before reading or changing the stored leaf. Physics owns leaf update and copy semantics; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Six numbers are copied per call; a new part inserts one leaf, an existing part updates that leaf without creating a duplicate, and an invalid box throws before mutation.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated; only the caller's tree state changes.
- Relative-frame coupling: Reviewed and inapplicable. One box leaf is updated in isolation with no frame coupling.
- Clearance pruning: Reviewed and applied. The leaf's containment check skips tree changes when the new box stays inside the old leaf box, so a contained move does no refit; otherwise the tree refits along the ancestor path.
- Continuous clearance: Reviewed and inapplicable. `put` stores one instantaneous box, not a swept interval.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs; tree balancing rotates or enlarges boxes deterministically.
- Approximation: Reviewed and applied. Exact six coordinates are retained; no rounding beyond binary64 input representation and no fitted bounds.
- Total cost: Reviewed and applied. A contained move costs one containment check and no leaf/tree update; a general move touches the leaf path and necessary ancestors in O(log n) expected work. No allocation for repeated `put` of an existing part except tree storage growth on new parts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`put` reuses the existing leaf for a known part number and the existing tree structure; invalid input leaves the prior leaf intact. State belongs to that tree only, with no global cache.

- satisfied: true

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.drop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drop` removes the box stored under the caller's part number; a number with no box changes nothing. Physics owns leaf removal and tree repair; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An absent number returns immediately; a present leaf is removed and its ancestors are refitted or retired as the tree requires.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One leaf is removed without coupling another box.
- Clearance pruning: Reviewed and applied. Removal touches only the leaf and its ancestor path; remaining leaves are not re-inserted, and future visits see exactly the surviving boxes.
- Continuous clearance: Reviewed and inapplicable. No interval is stored or evaluated.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and inapplicable. The stored boxes are exact copies of caller coordinates; removal drops one exactly.
- Total cost: Reviewed and applied. Absent drop costs one lookup and no allocation; present drop costs the ancestor path to repair the tree.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Dropping a part releases its leaf in that tree and leaves other trees and parts unchanged. There is no history or global cache.

- satisfied: true

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.visit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`visit` invokes the callback for every stored part whose box meets the query box, including boxes that only touch, in unspecified order. The stored boxes are not changed during the visit. Physics owns traversal and callback order contract; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The query box is compared against stored boxes; only leaves whose box overlaps the query are visited, and no separate list of all parts is built.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated; callbacks observe visits only.
- Relative-frame coupling: Reviewed and inapplicable. Query and boxes share the caller's coordinates; no frame coupling or attachment playback occurs.
- Clearance pruning: Reviewed and applied. Branch boxes enclose all descendant leaves, so a branch is skipped only when its enclosing box does not overlap the query; touching bounds count as overlap. No narrowphase or winding query runs in `visit`.
- Continuous clearance: Reviewed and inapplicable. The query is one box, not a swept interval.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Comparisons use exact stored coordinates; enclosing branch boxes contain their leaves, so omission implies no overlap on at least one axis and no false negative due to approximation.
- Total cost: Reviewed and applied. Visits follow only overlapping branches; output-sized callback work plus tree traversal is parameterized by the tree's internal node structure. No allocations per visit except traversal stack if the tree uses its own scratch; repeat visits reuse tree state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Visits use the tree's current stored boxes, so edits through `put`/`drop` are reflected immediately and no stale index remains. The tree is caller-owned with no global cache.

- satisfied: true
