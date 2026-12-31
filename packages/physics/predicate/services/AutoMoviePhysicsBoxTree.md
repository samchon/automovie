# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepare](../../src/services/AutoMoviePhysicsBoxTree.ts) returns an empty tree owned by one caller, through [prepareBoxTree](../../src/internal/surface-crossing/prepareBoxTree.ts). It chooses the pairs of a collision check, which belongs to Physics, and its leaves hold room for motion. Physics needs the candidates for [surface crossing](../../src/internal/surface-crossing/prepareSurfaceCrossing.ts). Render uses the same operation for its [persistent collision world](../../../render/src/internal/collision-inspection/createPersistentCollisionWorld.ts) and its [motion pairs](../../../render/src/internal/inspection-identity/findMotionCandidatePairs.ts). Parts are numbers and boxes are six coordinates, so no subject has a branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. Preparation creates no node. Leaves appear with the first `put`.
- Physical response: Reviewed and inapplicable. The index holds supplied boxes and starts no simulation.
- Coupling: Reviewed and inapplicable. No forces pass between boxes, so there are no groups.
- Collision pruning: Reviewed and applied. The tree prepared here lets `visit` skip whole subtrees.
- Continuous clearance: Reviewed and inapplicable. A box describes one instant or an interval that the caller already enclosed.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. Wide leaves only choose candidates. The exact boxes decide.
- Total cost: Reviewed and applied by source count. Setup is constant and creates one spare box of six numbers. N parts then keep N boxes, N leaves and N − 1 branches. The heights of two siblings differ by at most one, so the height grows with the logarithm of N. A list of boxes would compare all N at each query.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One tree, one map, one stack and one spare box serve every later call. The caller releases them by dropping the tree. No module state exists. What a visit finds follows from the exact boxes as last put in and not from the shape of the tree, so edits and their undo agree with a fresh tree. `src/services/AutoMoviePhysicsBoxTree.test.ts#matches a fresh tree after moving, dropping and restoring the same leaf` would detect an answer that depends on earlier edits. It passed a focused local run.

- satisfied: true

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.put

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[put](../../src/internal/surface-crossing/prepareBoxTree.ts) copies six numbers under the caller's part number and inserts or moves that leaf, which every later query of that caller reads. All three callers of the tree place their parts with it. Only a box whose least corner is at most its greatest corner on each axis is stored. Any other throws before the stored leaf is read or changed. The caller's array can change afterwards without moving the leaf.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. One lookup and six reads recognize an unchanged box, which then costs no write.
- Physical response: Reviewed and inapplicable. No response is solved.
- Coupling: Reviewed and inapplicable. Parts do not interact.
- Collision pruning: Reviewed and applied. Every ancestor encloses the wide leaf, so a skipped subtree cannot hold a match.
- Continuous clearance: Reviewed and inapplicable. The room around a moving leaf saves reinsertion and proves nothing between instants.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. The exact box is stored without rounding.
- Total cost: Reviewed and applied by source count. [updateDynamicAabbLeaf](../../src/internal/surface-crossing/updateDynamicAabbLeaf.ts) checks containment before it predicts a face, so a contained move predicts none and leaves the tree alone. An escaped leaf costs one removal and one insertion, each bounded by the height, and two new node records. The former leaf stays detached because a caller may still hold it. Its new room lasts two further steps of a steady motion, where a leaf without room would be reinserted at each. A face that did not move is not extended, so an infinite one stays infinite.

`src/services/AutoMoviePhysicsBoxTree.test.ts#rejects inverted and NaN box corners on put` would detect a stored box with a corner out of order on any axis or without an order. It passed a focused local run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A changed box is written into the spare array, which then trades places with the old one, so moves allocate no array. The leaf keeps the array that holds its exact box, so a query needs no lookup. `src/services/AutoMoviePhysicsBoxTree.test.ts#reuses Float64Array buffers on put updates and prunes disjoint subtrees at N=8 and 2N=16` would detect an array per move. `src/internal/surface-crossing/dynamicAabbTree.test.ts#placeCrossingLeaf holds steady-motion leaves without reinsertion and reinserts on jumps` would detect a needless reinsertion. Neither has a run on this revision.

- satisfied: true

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.drop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[drop](../../src/internal/surface-crossing/prepareBoxTree.ts) removes one part and does nothing for a number that has none. A caller needs it for a part that leaves the scene or loses its bounds, since its box would otherwise go on finding pairs. The number is free for a new box at once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. An absent part costs one lookup. A present one detaches its leaf and refits its ancestors.
- Physical response: Reviewed and inapplicable. No response is solved.
- Coupling: Reviewed and inapplicable. Parts do not interact.
- Collision pruning: Reviewed and applied. The refit shrinks the ancestors, so a removed box does not widen later queries.
- Continuous clearance: Reviewed and inapplicable. Removal says nothing about motion.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and inapplicable. A union of bounds is exact.
- Total cost: Reviewed and applied by source count. Two nodes disappear and at most the height is refitted. The refit stops at the first ancestor that neither its bounds nor its height change. A rebuild would insert the remaining N − 1 leaves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The other leaves and their boxes stay as they are. A part put in again gets a new leaf, and queries find it as in a fresh tree. `src/internal/surface-crossing/dynamicAabbTree.test.ts#refits after moving and deleting leaves keep exact unions and local balance` would detect an ancestor that no longer is the union of its children. It has no run on this revision.

- satisfied: true

# src/services/AutoMoviePhysicsBoxTree.ts#AutoMoviePhysicsBoxTree.ITree.visit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[visit](../../src/internal/surface-crossing/prepareBoxTree.ts) names each part whose exact box meets or touches a query. The three callers of the tree need those names as the only pairs worth an exact test. It shares the walk of [queryDynamicAabbTree](../../src/internal/surface-crossing/queryDynamicAabbTree.ts) and compares the exact box of each leaf that it receives.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. An empty tree or an inverted query visits no node. Otherwise the six query numbers are read once.
- Physical response: Reviewed and inapplicable. No response is solved.
- Coupling: Reviewed and inapplicable. Parts do not interact.
- Collision pruning: Reviewed and applied. A disjoint node ends its subtree. A leaf that survives costs one comparison with its exact box. The tree makes no narrowphase or winding test.
- Continuous clearance: Reviewed and inapplicable. The answer covers the boxes as last put in.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. Wide leaves never lose a match, and the exact box removes one that only the added room admits.
- Total cost: Reviewed and applied by source count. A query visits at most 2N − 1 nodes for N parts and one node when it misses the root, where a list compares N boxes. All N wide leaves can overlap without a match, so no logarithmic bound is claimed. A visit creates one callback and no array.

`src/services/AutoMoviePhysicsBoxTree.test.ts#finds a box that only touches, and none by the room that a moving one keeps` would detect a lost touch, and a match with the room of a wide leaf alone. It passed a focused local run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every visit reuses the tree and its stack. A nested visit works above the frame of its caller, and each frame is released even when the callback throws. `src/services/AutoMoviePhysicsBoxTree.test.ts#a nested miss leaves both touching siblings for the outer visit` and `src/services/AutoMoviePhysicsBoxTree.test.ts#nested hits and early exits leave each visit in its own order` would detect a nested visit that consumes the pending nodes of its caller. `src/services/AutoMoviePhysicsBoxTree.test.ts#reads six query coordinates once across %i overlapping leaves` would detect a query read again for each leaf. The two nested cases passed a focused local run, and the last has no run on this revision.

- satisfied: true
