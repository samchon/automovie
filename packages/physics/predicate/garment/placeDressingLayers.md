# src/garment/placeDressingLayers.ts#placeDressingLayers

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`placeDressingLayers` forwards the wearer, ordered layer supports, cuts, centres, vertex selection, optional solver, stance, deviation and optional bearing reducer to `src/internal/dressing/placeGarmentLayers.ts#placeGarmentLayers`. It returns drawable layer surfaces with physical particle sources and findings named by the declared index or input ordinal. Missing triangles, unknown origins, unsupported holds, absent left axis and failed wear remain beside the usable layers. Inputs come entirely from the caller, and no branch names a subject.

Physics owns placement and the rest response; Geometry supplies garment section, left-axis, thickness and wearer-reduction operations through its public root. The operation composes one rest placement and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `placeGarmentLayers` prepares a garment section only for a held opening, reduces the wearer only for a supported drape, defers body bounds until a flat chart needs them, and creates branch clearance only when obstacles exist.
- Animation separation: Reviewed and applied to the explicitly requested non-animation placement. Flat charts start zero dynamics simulations; each admitted drape request invokes the supplied solver once, and the default `src/internal/garment-wear/fitGarment.ts#fitGarment` draws separated stitches when required and settles the joined garment through `wearGarment` and `settleGarment`. No animation generation, playback or fallback is run, no authored pose is overridden, and no supplied curve, timing or attachment is mutated on success or failure.
- Relative-frame coupling: Reviewed and applied. Each drape solve fixes its wearer and already placed layers and receives earlier layers only as ordered lower obstacles; no reaction returns from an outer layer to an inner one. For L successful placements there are at most L(L-1)/2 directed lower-layer dependencies and no coupled reaction group.
- Clearance pruning: Reviewed and applied. Placement and `src/internal/dressing/branchClearance.ts#branchClearance` prune candidate boxes with `src/internal/dressing/separated.ts#separated`, which compares outward-rounded binary64 gap lower bounds from `src/internal/clearance/lowerSum.ts#lowerSum` against outward-rounded margins from `src/internal/dressing/upperMidpoint.ts#upperMidpoint`, `src/internal/clearance/upperHalf.ts#upperHalf`, and `src/internal/dressing/garmentBranchMargins.ts#garmentBranchMargins`. For B obstacles and L layers the loop visits B boxes per completed layer; surviving pairs receive one crossing query, at most one gap query and at most V point classifications for a V-row layer, with winding only for closed obstacles inside their boxes.
- Continuous clearance: Reviewed and inapplicable to the placement boxes. They admit one rest pose and certify no swept interval; dynamic contacts during sewing belong to the supplied solver and are not asserted here.
- Geometric refinement: Reviewed and applied to forwarding. Placement adds no outer correction loop; `wearGarment` reports seam, settlement, extension and penetration failures, and placement preserves solver errors and warnings in declaration order. The supplied solver owns internal iteration counts.
- Approximation: Reviewed and applied. `bearGarments` resolves seam copies before reduction; accepted deviation is added to support clearance so triangle-inequality displacement is covered. Flat seam copies must agree component by component and are never averaged. One rotation is computed per distinct chart placement.
- Total cost: Reviewed and applied. One rotation per distinct chart replaces one per row; obstacle construction allocates 3P doubles and maps I indices once for a P-particle lower surface; zero layers skip body and obstacle preparation on the checked path; separated obstacles and lower layers are pruned in O(1) per box pair using outward-rounded bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`placeGarmentLayers` shares section, bearing, branch-clearance readers and mapped obstacle surfaces across one request, and `branchClearance` shares each obstacle's crossing, containment and gap readers across layers. The current layer receives its own gap surface only when needed. A fresh call creates new local arrays in layer order, so an edit or undo cannot observe stale boxes or a previous warning list. Nothing is retained after return and no global cache exists.

- satisfied: true
