# src/services/AutoMoviePhysicsLooseGrouping.ts#AutoMoviePhysicsLooseGrouping.group

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: partition of loose members and relevant led bodies into independent simulation groups (`readonly IGroup[]`, each with rising `members` and rising `leaders`) plus reference findings in `IAutoMovieStagingResult`, owned by Physics (`AutoMoviePhysicsLooseGrouping.group` delegating to `src/internal/loose-grouping/groupLoose.ts`, `listRooms.ts`, and `canMeet.ts`).

Every group edge derives from declared holds (`joins`), explicit non-local couplings (`together`), conservative reach rooms (`listRooms`), and non-passing time-box overlap (`canMeet`), serving any unrelated loose-simulation request across full lifetimes with no subject-specific branches, static geometry ownership leaks, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsLooseGrouping.test.ts` passed (`10/10`).

[groupLoose](../../src/internal/loose-grouping/groupLoose.ts) keeps explicit holds even if no shape enters the spatial sweep. A held leader can therefore appear in a group without producing a candidate contact. All cited counts predate this batch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

A leader with no solid cannot meet a free or unbounded member. The earlier pair test treated an unknown opposite box as contact before considering absence. This can change the groups used by Kinematics for a flight. The reported miss at 0.5 s is 0.1339745962155614 m. Its cause and its resolution in the consumer remain unverified. Physics must preserve the empty sentinel through room widening and time intersections, retain explicit holds, and exclude a fully covered empty room independently of its partner.

- Requested work: Reviewed and applied. Drops out-of-range joins/together indices with `"reference"` findings, indexes `contacts` once by body (`contactsByBody`) so unrelated contacts are never inspected (`AutoMoviePhysicsLooseGrouping.test.ts` checks `unrelatedContactReads === 0`), skips `canMeet` on disjoint union envelopes (`envelopesApart`), and streams sorted box knots with early exit on the first overlapping non-passing interval in `canMeet` (`10/10` passed).
- Physical response: Reviewed and inapplicable. Conservative pre-simulation connectivity partition with zero dynamic simulation starts.
- Coupling: Reviewed and applied. Computes exact connected components of possible reaction paths (`Sets.labelDisjointSet`) from member-to-member holds, `together` sets, and conservative reach-room overlaps, then attaches every leader that holds or can meet any member of each group, so independent loose parts simulate separately in smaller groups while never splitting parts that can interact.
- Collision pruning: Reviewed and applied. The two sweeps use [projectBoundedAxis](../../src/internal/spatial-search/projectBoundedAxis.ts) instead of a fixed X axis. Fully covered empty rooms enter neither sweep. With 8 or 16 empty leaders and one unbounded member, there are zero leader candidates, zero box comparisons and zero physical contact queries. One explicit hold still adds its leader. An unknown interval keeps a candidate. The source counts await consumer measurements.
- Continuous clearance: Reviewed and applied to connectivity only. [listRooms](../../src/internal/loose-grouping/listRooms.ts) rounds accumulated reach and outer faces outwards. [meetBoxes](../../src/internal/loose-grouping/meetBoxes.ts) advances each holder to the left knot, preserves known absence and falls back to a hull for inconsistent finite boxes. [canMeet](../../src/internal/loose-grouping/canMeet.ts) splits actual overlaps at rule changes and handles a single shared instant separately. The caller must enclose motion throughout each stretch. This partition makes no impact-time claim.
- Contact and convergence: Reviewed and inapplicable. Graph shortest-path relaxation (`listRooms`) and disjoint-set union (`Sets.labelDisjointSet`) terminate deterministically with zero iterative contact-solver rounds.
- Approximation: Reviewed and applied. Uses conservative reach-expanded AABB envelopes and time-stretch boxes that may merge non-colliding nearby parts (conservatively over-grouping) while never separating parts that can meet; exact intersection of equal-reach chains preserves order invariance across all join permutations.
- Total cost: Reviewed and applied. The member sweep sorts M rooms and visits projected overlaps plus at most M separating frontiers. The bipartite sweep adds L leaders and can still visit M × L pairs. For H holders and T distinct knots, after sorting, intersection costs O(H × T) plus one pass over the rows, with H cursors and a six-number hull instead of a search per row and stretch. Separated time streams sort zero rule endpoints. For C relevant contacts and U overlapping stretches, the worst rule work is O(C log C + C × (U + C)) excluding part-list scans. No matched allocation or release run.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Request-scoped preparation of `heldByMember`, `contactsByBody`, `memberEnvelopes`, `leaderEnvelopes`, `membersByLabel`, and `heldLeadersByLabel` once before sweep-and-prune pair checks avoids repeated rescans across candidate pairs.

No global caches exist, and `AutoMoviePhysicsLooseGrouping.test.ts` (`10/10`) verifies join-order invariance and `regroups after moving a holder and restores the original groups in either join order` against a fresh `group(...)` calculation.

The holder cursors live for one intersection only. Reuse of membership after an edit would require both reach and contact-window validity. Rebuild from the supplied joins and rooms and compare against a fresh request, including the empty leader and Kinematics flight case. This batch has no independent review or consumer run.

- satisfied: false
