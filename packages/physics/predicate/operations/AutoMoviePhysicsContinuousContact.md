# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.collisionFreeStepSize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[collisionFreeStepSize](../../src/operations/AutoMoviePhysicsContinuousContact.ts) calls the [Physics calculation](../../src/internal/continuous-contact/collisionFreeStepSize.ts). The caller supplies candidate count, a normalized cap and a bounded query. Both cloth edges and moving rigid features can use the same filter. The caller owns candidate construction, motion and reaction. Physics owns the minimum over candidate times.

A candidate can be undecided before another reports impact at 0.7. The old aggregation still offered 0.7 as certified. The step filter must withhold all positive travel and preserve the first undecided witness and the earliest known impact index.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

Source review only. The [result contract](../../src/internal/continuous-contact/ICollisionFreeStepSizeResult.ts) distinguishes known impact from uncertainty.

- Requested work: Reviewed and applied. The empty list or zero cap needs no query. A hit at zero needs no later callback. In the five-candidate case the caps must be 1, 0.7, 0.35, 0.35 and 0.2.
- Physical response: Reviewed and inapplicable. The solver supplies the candidates and evaluates them. The reduction starts zero simulations.
- Coupling: Reviewed and inapplicable. Candidates share a time cap and no reaction groups. A hit changes only the next horizon.
- Collision pruning: Reviewed and applied. The callback receives the shortest known horizon. Earlier uncertainty cannot exclude a hit at zero, so finish the remaining prefix until the cap vanishes. Broadphase and winding belong to the callback and have no fixed count here.
- Continuous clearance: Reviewed and applied. A clear callback certifies its entire requested prefix. Each earlier prefix covers the shorter one. An unresolved callback supplies no lower bound on the first impact.
- Contact and convergence: Reviewed and applied. There are no solver rounds. Keep the earliest known index on ties and the first unresolved witness. A certified immediate hit settles the minimum even after uncertainty.
- Approximation: Reviewed and inapplicable. No fitted trajectory or interpolated contact occurs here. Clamping protects the requested horizon. The caller must supply valid times and full interval certificates.
- Total cost: Reviewed and applied by source count. With N candidates, one forward scan uses at most N callbacks, one returned record and constant retained state. For times 0, 0.8 an unconditional scan needs two calls and early exit needs one. For an unresolved first candidate and no zero hit, both scans require N.

[Case source](../../src/internal/continuous-contact/collisionFreeStepSize.test.ts) was read only. The internal shrinking-horizon case expects impact 0.2 at index 3. Public forwarding, ties, immediate impact and an unresolved prefix still need coverage. No same-revision run or independent review is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The running minimum belongs to one invocation. An edit to the candidate order can change the returned index or first witness, so a new list requires a fresh reduction. Compare the original and restored lists including witness order. No fresh-versus-restored run or downstream check was performed.

- satisfied: false

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.isCornerApartFromFace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[isCornerApartFromFace](../../src/operations/AutoMoviePhysicsContinuousContact.ts) calls the [Physics calculation](../../src/internal/continuous-contact/isCornerApartFromFace.ts). The public operation asks whether a moving point stays strictly beyond a distance from a linearly moving triangle. The same inequality serves a cord tip beside fabric and a rigid mesh vertex beside a panel. The bending surface walk can ask up to six such questions per triangle pair.

With zero boxes a point five metres from the face could still pass the first coordinate test. A split counter also failed to charge rejected children. Apply the budget before touching the inputs and charge every examined region.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

Source review only. See the [fixed directions](../../src/internal/continuous-contact/isSeparatedAlongDirection.ts), [box walk](../../src/internal/continuous-contact/proveApart.ts) and [bending caller](../../src/internal/surface-gap/proveBendingPassage.ts).

- Requested work: Reviewed and applied. With no box allowance, read no endpoints. A separating coordinate or face normal avoids tolerance construction and subdivision. A crossing must reach the unresolved path.
- Physical response: Reviewed and inapplicable. The point and all three triangle paths are prescribed. There are zero unknown forces or simulation starts.
- Coupling: Reviewed and inapplicable. One feature comparison produces a Boolean. No impulse flows to a second feature, so zero coupled groups form.
- Collision pruning: Reviewed and applied. One vertex and one face need no hierarchy or winding. Up to thirteen fixed directions precede the interval walk. Drop a triangle child only if its least u plus least v exceeds one.
- Continuous clearance: Reviewed and applied. A common signed projection at both times bounds every intermediate affine corner difference. In the fallback each coordinate is affine in each of time, u and v separately. Enclose its eight values with a rounding margin before excluding any box.
- Contact and convergence: Reviewed and applied. There is no response iteration. An open box at tolerance, budget or representability limits prevents proof. A false answer includes both crossing and insufficient work.
- Approximation: Reviewed and applied. Linear endpoints are the supplied law. A curved trajectory needs the caller’s deviation bound. Neither tolerances nor a negative result certify an impact.
- Total cost: Reviewed and applied by source count. For B allowed boxes at most 3B axis spreads are needed, plus one fixed-direction pass and a depth-first stack of six numbers per pending box. The old split counter could visit three boxes with B equal to two. A fixed tilted separator needs zero stack entries in either implementation.

[Case source](../../src/internal/continuous-contact/proveApart.test.ts) was read only. Public cases distinguish a face crossing from passage beyond its long edge, a tilted separator at one box and a moving face requiring subdivision. Zero boxes and exact visit counts remain unverified. No same-revision run or independent review is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The direction pass and the fallback use the same eight supplied positions. Build one set of axis values and tolerances only after direction rejection. Children reuse them. Face coordinates, scale, separation or time changes require a new query. Compare restored inputs through the bending walk. No fresh-versus-restored run or downstream check was performed.

- satisfied: false

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.isEdgeApartFromEdge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[isEdgeApartFromEdge](../../src/operations/AutoMoviePhysicsContinuousContact.ts) calls the [Physics calculation](../../src/internal/continuous-contact/isEdgeApartFromEdge.ts). Physics checks one pair of straight moving segments, whether two cord spans or sides of different mesh triangles. A bending triangle pair can request up to nine edge pairs. The public distance applies to all points of both segments.

Parallel edges with disjoint x ranges could pass even when no boxes were allowed. Splitting could examine a second child beyond budget. Stop before direction or tolerance work when no region can be visited.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

Source review only. See the [fixed directions](../../src/internal/continuous-contact/isSeparatedAlongDirection.ts), [box walk](../../src/internal/continuous-contact/proveApart.ts) and [bending caller](../../src/internal/surface-gap/proveBendingPassage.ts).

- Requested work: Reviewed and applied. Zero budget suppresses every direction and box. Parallel separated segments can stop on one coordinate. A crossing needs the enclosure path.
- Physical response: Reviewed and inapplicable. All four segment endpoints follow supplied paths. Neither edge is driven by an unknown reaction. Zero simulations start.
- Coupling: Reviewed and inapplicable. Both segments move independently of the answer. There are zero interacting solver groups.
- Collision pruning: Reviewed and applied. Test at most seven fixed axes including two edge cross products and two centre differences. The unit square covers the two independent edge parameters. No triangle trimming, broadphase search or winding count applies.
- Continuous clearance: Reviewed and applied. A fixed direction must separate both sets of endpoints in the same order at both times. Otherwise enclose each component over all eight corners of the time and two-edge box. A component excludes the full box only outside its outward margin.
- Contact and convergence: Reviewed and applied. No contact forces are solved. A first unresolved box stops the proof. All boxes must be excluded before returning true, including the last sibling remaining at budget exhaustion.
- Approximation: Reviewed and applied. Use affine interpolation of both moving endpoints with a dot-product error allowance and an absolute underflow allowance. A degenerate axis cannot prove separation. Keep the interval fallback.
- Total cost: Reviewed and applied by source count. A budget B permits at most B visited boxes with three component ranges each. Previously one split plus two separated children could spend three visits for B equal to two. The stack holds six scalars per pending region until return. A direction proof never allocates it.

[Case source](../../src/internal/continuous-contact/proveApart.test.ts) was read only. Public cases include edges crossing halfway and parallel edges offset by 0.1 m at a 0.02 m threshold. The synthetic spread counter exercises the internal walker. Neither establishes the zero-budget public boundary. No same-revision run or independent review is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No persistent pair state is valid after either edge moves. Prepare each component once for a difficult pair, share it across descendants and discard it on return. Swapping the edges or restoring one after an edit needs a fresh comparison at unchanged distance. No fresh-versus-restored run or downstream check was performed.

- satisfied: false

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.computeVertexFaceTolerances

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[computeVertexFaceTolerances](../../src/operations/AutoMoviePhysicsContinuousContact.ts) calls the [Physics calculation](../../src/internal/continuous-contact/tightInclusionTolerances.ts). Physics supplies parameter widths for the time and two barycentric coordinates from the caller’s distance tolerance and caps. The same scale rule fits a large moving face or a tiny stationary one. The vertexFace member and the corner proof use this calculation.

Subtracting a remote point from both face endpoints before measuring their difference can erase a unit edge at a coordinate of 2^54. Use the original edge coordinates and bound relative motion directly.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

Source review only. See [directed addition](../../src/internal/clearance/upperSum.ts) and the [subdivision stop](../../src/internal/continuous-contact/proveApart.ts).

- Requested work: Reviewed and applied. Only widths for this point and triangle are requested. Zero rates select the supplied caps. A successful fixed separator needs no call from the proof.
- Physical response: Reviewed and inapplicable. This is a change of parameter scale for prescribed vertex motion. It starts zero simulations.
- Coupling: Reviewed and inapplicable. The three rates share a numerical tolerance and create zero physical reaction groups.
- Collision pruning: Reviewed and inapplicable. No collision is discarded here. One triangle and one vertex determine the widths. Pair traversal and winding counts are zero.
- Continuous clearance: Reviewed and applied. Use the largest relative rate over the face and the two endpoint lengths for each edge parameter. One third of the distance per parameter bounds their combined variation in the infinity norm. Widths alone never decide separation.
- Contact and convergence: Reviewed and applied as a stopping limit. No solver starts or contact updates. A small box ends subdivision as unproven when its enclosure still includes contact.
- Approximation: Reviewed and applied. Use directed differences and round a positive quotient downward. An unrepresentably small width gives zero and the caller must retain its budget and representability stops.
- Total cost: Reviewed and applied by source count. For eight input positions the old difference grid allocated eight vector records and a result. Scalar rate and edge bounds need only the returned width record. No later box rebuilds the grid. Arithmetic cost at extreme scales remains unmeasured.

[Case source](../../src/internal/continuous-contact/tightInclusionTolerances.test.ts) was read only. The public 20 m motion over a 0.01 m triangle expects time 1e-6 / 60 and coordinate widths 1e-6 / 0.03. Large offsets and restoration are uncovered. No same-revision run or independent review is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The point proof requests one width triple after fixed-axis failure. The direct and grouped public calls use the same formula. Moving one triangle corner invalidates its incident rates, so compare the restored call to a fresh evaluation at both caps. No fresh-versus-restored run or downstream check was performed.

- satisfied: false

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.computeEdgeEdgeTolerances

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[computeEdgeEdgeTolerances](../../src/operations/AutoMoviePhysicsContinuousContact.ts) calls the [Physics calculation](../../src/internal/continuous-contact/tightInclusionTolerances.ts). The edgeEdge member and the two-edge proof use Physics parameter widths for any two linearly moving segments. Either edge can collapse to a point or translate with the other. The caller supplies both caps and the distance tolerance.

A remote second segment can hide the length of the first in rounded pair differences. A time bound reconstructed from rounded positions can also lose a small change. Measure the edges themselves and enclose the relative endpoint changes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

Source review only. See [directed addition](../../src/internal/clearance/upperSum.ts) and the [subdivision stop](../../src/internal/continuous-contact/proveApart.ts).

- Requested work: Reviewed and applied. Read four endpoint motions and the two lengths of each edge at the two times. A stationary pair needs no divisions for zero rates. The fixed-axis path skips this calculation.
- Physical response: Reviewed and inapplicable. The given segment positions determine the widths algebraically. No dynamics are fitted and no simulations start.
- Coupling: Reviewed and inapplicable. Four endpoint combinations bound relative motion. They define zero groups for a coupled solve.
- Collision pruning: Reviewed and inapplicable. Parameter scaling never removes a candidate. It constructs no tree, intersects no faces and performs no winding tests.
- Continuous clearance: Reviewed and applied. The four relative endpoint velocities bound all interpolated pairs by convexity. Each edge length is largest at an endpoint in the infinity norm. Reserve one third of the tolerance for each independent coordinate.
- Contact and convergence: Reviewed and applied as a stopping limit. There are zero constraint rounds. A width only limits refinement. It cannot turn an unresolved feature query into a clearance certificate.
- Approximation: Reviewed and applied. Outward bounds on the relative rates and downward widths keep each term within its allotted change. A zero rate uses the caller cap. No fitted model replaces endpoint interpolation.
- Total cost: Reviewed and applied by source count. Four three-component relative rates and four edge lengths suffice. The previous eight pair vectors disappear while the one returned triple remains. The constant number of arithmetic operations and release costs still need measurement on the same pair.

[Case source](../../src/internal/continuous-contact/tightInclusionTolerances.test.ts) was read only. The public stationary degenerate pair expects caps 0.5 and 0.25. Relative translation, large offsets and agreement with the grouped member remain unverified. No same-revision run or independent review is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One tolerance record serves the edge walk. Nothing is retained between calls, since a changed endpoint or cap can alter any split choice. Check an edit and undo with the grouped edgeEdge member and with the direct operation. No fresh-versus-restored run or downstream check was performed.

- satisfied: false
