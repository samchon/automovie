# src/services/AutoMoviePhysicsLooseGrouping.ts#AutoMoviePhysicsLooseGrouping.group

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`group` forwards the caller's loose members with their loose intervals and reach, leaders with time-stamped boxes, joins, explicit together sets and contact rules to `src/internal/loose-grouping/groupLoose.ts#groupLoose`. It returns groups of member indices and leader indices that can touch or hold each other over the member's loose time. All geometry, intervals, reaches and contact rules come from the caller; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only members loose for any time and leaders referenced by holds/contact boxes are indexed; empty member lists return empty groups; explicit together sets are applied without geometry checks.
- Animation separation: Reviewed and applied. Grouping reads supplied motion boxes, reaches and contact rules; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Members held to another member or leader are joined into one group while their loose intervals overlap; unheld members with disjoint reach/box domains stay separate. For M members the output has between 1 and M groups, each group's size being the transitive closure of holds/contact-overlap edges; leaders appear in every group they can reach. No carrier trajectory is re-simulated; leader boxes are read as supplied.
- Clearance pruning: Reviewed and applied. Sweep-and-prune on time boxes uses prepared envelopes/`membersByLabel`/`heldLeadersByLabel` and skips pairs whose time boxes or reaches are disjoint; explicit together sets bypass spatial queries. No narrowphase triangle/winding work runs.
- Continuous clearance: Reviewed and applied to reach/box overlap: contact groups connect only if member envelopes can meet at some second over their loose interval using supplied reach/box bounds; continuous swept boxes are merged/intersected using conservative endpoints and time stretches. Uncertain/unbounded boxes remain potentially meeting rather than being dropped.
- Geometric refinement: Reviewed and inapplicable. Grouping uses interval/box intersection, not bisection or root refinement; no force solver rounds run.
- Approximation: Reviewed and applied. Reach is an upper bound on member extent plus thickness; boxes are conservative caller bounds, with three positive infinities/three negative infinities encoding absent solids and opposite order encoding unconstrained; group over-approximation is explicitly allowed by contract but no candidate that could touch is omitted.
- Total cost: Reviewed and applied. O(M^2) sweep-and-prune comparisons worst case, with precomputed envelopes and label indexes avoiding repeated rescans across holds/contacts; output sizes are number of members plus incidences of leaders in groups.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All envelopes, holder cursors and label maps are request-scoped and released on return; nothing survives grouping, so an edit recomputes groups from current intervals/reaches/boxes. Prepared envelopes share data across sweeps within the request; no global cache exists.

- satisfied: true
