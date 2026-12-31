# src/services/AutoMoviePhysicsLooseGrouping.ts#AutoMoviePhysicsLooseGrouping.group

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: partition of loose members and relevant led bodies into independent simulation groups (`readonly IGroup[]`, each with rising `members` and rising `leaders`) plus reference findings in `IAutoMovieStagingResult`, owned by Physics (`AutoMoviePhysicsLooseGrouping.group` delegating to `src/internal/loose-grouping/groupLoose.ts`, `listRooms.ts`, and `canMeet.ts`).

Every group edge derives from declared holds (`joins`), explicit non-local couplings (`together`), conservative reach rooms (`listRooms`), and non-passing time-box overlap (`canMeet`), serving any unrelated loose-simulation request across full lifetimes with no subject-specific branches, static geometry ownership leaks, or kinematics scheduling. Kinematics is the only production caller, in `../kinematics/src/internal/loose-running/groupLoose.ts`.

[groupLoose](../../src/internal/loose-grouping/groupLoose.ts) keeps explicit holds even if no shape enters the spatial sweep. A held leader can therefore appear in a group without producing a candidate contact.

The caller must give boxes that enclose the motion of each leader and holder, and a reach that encloses each member. Kinematics takes the boxes from the cubics of each root in `../kinematics/src/internal/edge-passing/boxesOfBodies.ts`, rounds them outward and gives a body without known pieces a box without an end. Where a later solve takes a body out of its box, `../kinematics/src/internal/leg-solving/findReached.ts` adds the box of the finished way and asks for the groups again.

Nobody else has reviewed the operation, and no consumer run covers this source. No case draws matter out farther than its estimated reach beside another group.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

A leader with no solid meets nothing, also beside a member that can be anywhere. The empty box stays empty through widening and intersection. A flight was once reported to miss by 0.134 m at 0.5 s with other groups. Whether this source resolves that is not verified.

- Requested work: Reviewed and applied. Drops out-of-range joins/together indices with `"reference"` findings, indexes `contacts` once by body (`contactsByBody`) so unrelated contacts are never inspected (`AutoMoviePhysicsLooseGrouping.test.ts` checks `unrelatedContactReads === 0`), skips `canMeet` on disjoint union envelopes (`envelopesApart`), and streams sorted box knots with early exit on the first overlapping non-passing interval in `canMeet`. `src/services/AutoMoviePhysicsLooseGrouping.test.ts##8328: streamed canMeet exits early without scanning remaining knots and indexes member holds and contacts linearly` counts these visits.
- Physical response: Reviewed and inapplicable. Conservative pre-simulation connectivity partition with zero dynamic simulation starts.
- Coupling: Reviewed and applied. Computes exact connected components of possible reaction paths (`Sets.labelDisjointSet`) from member-to-member holds, `together` sets, and conservative reach-room overlaps, then attaches every leader that holds or can meet any member of each group, so independent loose parts simulate separately in smaller groups while never splitting parts that can interact.
- Collision pruning: Reviewed and applied. The two sweeps use [projectBoundedAxis](../../src/internal/spatial-search/projectBoundedAxis.ts) instead of a fixed X axis. Fully covered empty rooms enter neither sweep. With 8 or 16 empty leaders and one unbounded member, there are zero leader candidates, zero box comparisons and zero physical contact queries. One explicit hold still adds its leader. An unknown interval keeps a candidate. The source counts await consumer measurements.
- Continuous clearance: Reviewed and applied. Physics excludes a pair only over its whole common time, from the reach and the boxes that it is given. The reach of loose matter in `../kinematics/src/internal/loose-running/drawnReach.ts` is an estimate, since a load can draw matter out farther. So the consumer proves it behind the run. `../kinematics/src/internal/loose-running/boxesOfMatter.ts` lays the hulls of all stored cubics around the matter, with their stated error and its thickness, and rounds outward. `findReached.ts` groups once more with these boxes and with reaches that `widenReaches.ts` lets grow to hold them. A movement stays only where the same things run together then. Otherwise it is played again, and where the runs cannot wait for each other it is told as `undecided`. The error of a stored cubic is read at the computed states in `src/internal/loose-simulation/storeStates.ts`, so this proof is as good as that number. Inside of Physics: [listRooms](../../src/internal/loose-grouping/listRooms.ts) rounds accumulated reach and outer faces outwards. [meetBoxes](../../src/internal/loose-grouping/meetBoxes.ts) advances each holder to the left knot, preserves known absence and falls back to a hull for inconsistent finite boxes. [canMeet](../../src/internal/loose-grouping/canMeet.ts) splits actual overlaps at rule changes and handles a single shared instant separately. The caller must enclose motion throughout each stretch. This partition makes no impact-time claim.
- Contact and convergence: Reviewed and inapplicable. Graph shortest-path relaxation (`listRooms`) and disjoint-set union (`Sets.labelDisjointSet`) terminate deterministically with zero iterative contact-solver rounds.
- Approximation: Reviewed and applied. Uses conservative reach-expanded AABB envelopes and time-stretch boxes that may merge non-colliding nearby parts (conservatively over-grouping) while never separating parts that can meet; exact intersection of equal-reach chains preserves order invariance across all join permutations.
- Total cost: Reviewed and applied. The member sweep sorts M rooms and visits projected overlaps plus at most M separating frontiers. The bipartite sweep adds L leaders and can still visit M × L pairs. For H holders and T distinct knots, after sorting, intersection costs O(H × T) plus one pass over the rows, with H cursors and a six-number hull instead of a search per row and stretch. Separated time streams sort zero rule endpoints. For C relevant contacts and U overlapping stretches, the worst rule work is O(C log C + C × (U + C)) excluding part-list scans. No matched allocation or release run. A finished movement asks for its groups once more, which costs one further call and no step.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Request-scoped preparation of `heldByMember`, `contactsByBody`, `memberEnvelopes`, `leaderEnvelopes`, `membersByLabel`, and `heldLeadersByLabel` once before sweep-and-prune pair checks avoids repeated rescans across candidate pairs.

No global caches exist. `src/services/AutoMoviePhysicsLooseGrouping.test.ts#regroups after moving a holder and restores the original groups in either join order` compares an edit and its undo with a fresh calculation.

The holder cursors live for one intersection only. One request answers once, so groups are not kept beyond it: whether they still hold after an edit depends on every reach, box and contact window, and reading these again is the calculation itself. The case above was not run on this source.

- satisfied: true
