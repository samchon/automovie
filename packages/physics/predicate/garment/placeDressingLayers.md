# src/garment/placeDressingLayers.ts#placeDressingLayers

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[placeDressingLayers](../../src/garment/placeDressingLayers.ts) passes the wearer's mesh, ordered supports, cuts, centres, vertex selection, stance and optional solver to [placeGarmentLayers](../../src/internal/dressing/placeGarmentLayers.ts). The output contains drawable surfaces with physical particle sources. Findings use the declared index when supplied and the input ordinal otherwise. An unavailable left axis returns an empty placement with its reason. Missing triangles, unknown origins and unsupported holds produce layer findings. A failed wear can still supply a surface alongside its errors.

[requiresGarmentDrape](../../src/internal/dressing/requiresGarmentDrape.ts) decides from seams, holds, panels, folds, closures, overlays and wrapping. A free single chart uses its placement. A constrained cut uses the supplied cloth solver. Geometry owns sections, thickness and rotation. Physics owns the rest response. Compiler [installDressing](../../../compiler/src/internal/session/dressing/dressingProvider.ts) supplies the solver and bearing query to human.layers and forwards the placement to fit and drawing. No branch selects a particular wearer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in part. [placeGarmentLayers](../../src/internal/dressing/placeGarmentLayers.ts) prepares a section only for a held opening and reduces the skin only for a supported drape. It defers body bounds until a flat chart needs them and branch preparation until a placed layer has obstacles.
- Physical response: Reviewed and applied. For D admitted drape requests with a solver there are D wear calls. Flat placements start zero simulations. In the default [fitGarment](../../src/internal/garment-wear/fitGarment.ts), failed preparation stops there. [wearGarment](../../src/internal/garment-wear/wearGarment.ts) draws separated stitches when required and settles the joined garment once. Each [settleGarment](../../src/internal/garment-wear/settleGarment.ts) starts one loose solve or two when a timed fall is split.
- Coupling: Reviewed and applied. Each solve has one sheet with its stitches or ties. Its wearer and already placed layers remain fixed. Across L successful placements there are at most L(L−1)/2 directed lower-layer dependencies.
- Collision pruning: Reviewed and applied to placement. For B branches, [branchClearance](../../src/internal/dressing/branchClearance.ts) visits B boxes per completed layer. An axis gap above the maximum margin skips crossing, containment and gap work. Each surviving pair gets one crossing query, at most one gap query and at most V point classifications for a V-row layer. Open branches get zero classifications. A flat chart uses at most one further solver clearance query after testing lower and body boxes.
- Continuous clearance: Reviewed and inapplicable to the placement boxes. They admit only a rest position. Dynamic contacts during sewing belong to [settleLooseRest](../../src/internal/loose-simulation/settleLooseRest.ts). No endpoint box certifies a swept interval.
- Contact and convergence: Reviewed and applied to forwarding. [wearGarment](../../src/internal/garment-wear/wearGarment.ts) reports seam, settlement, extension and penetration failures. Placement retains the solver reasons and warnings. There is no outer correction loop. The supplied solver controls the internal iteration count.
- Approximation: Reviewed and applied. [bearGarments](../../src/internal/dressing/bearGarments.ts) resolves seam copies before reduction. The support clearance increases by the accepted deviation, covering that much displacement by the triangle inequality. Flat seam copies must agree component by component. Placement never averages a disagreement.
- Total cost: Reviewed and incomplete. One rotation per distinct chart replaces one per row. For P particles and I indices in a requested lower surface, obstacle allocates 3P doubles and maps I indices once, independent of outer count. For zero layers the [empty placement control](../../src/internal/dressing/measureDressingCoverage.test.ts) requires no body or obstacle access while preserving axis errors and deviation warnings. The revised path and its costs remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[placeGarmentLayers](../../src/internal/dressing/placeGarmentLayers.ts) scopes rotations to a chart placement and shares section, bearing and obstacle data across the request. obstacle reuses the lower positions and particle indices while computing the clearance for each outer thickness. [branchClearance](../../src/internal/dressing/branchClearance.ts) shares each reached branch's crossing, side and gap readers across layers. The current garment gets its own gap surface only when needed.

Compiler [installDressing](../../../compiler/src/internal/session/dressing/dressingProvider.ts) passes the context-bound queries from [registerGarmentWear](../../src/internal/dressing/registerGarmentWear.ts). Changing an outer support changes its worn input without changing the worn inputs below it. Changing a lower surface passes new positions to affected outer queries. A fresh placement recreates its local arrays in layer order, so undo does not read stale per-call boxes or carry a previous warning list. There are no moving pair lists or global stores in this operation.

- satisfied: true
