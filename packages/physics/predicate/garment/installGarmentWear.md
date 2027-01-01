# src/garment/installGarmentWear.ts#installGarmentWear

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[installGarmentWear](../../src/garment/installGarmentWear.ts) supplies a function that binds a compiler context to the bearing and wear queries. [registerGarmentWear](../../src/internal/dressing/registerGarmentWear.ts) registers human.bearing for the supplied wearer and deviation and human.worn for a cut, support, left axis and ordered lower obstacles. The latter stores the whole wear result as its value. The outer query's success means that a result was produced. It does not discard an unsuccessful fit or its warnings. [placeGarmentLayers](../../src/internal/dressing/placeGarmentLayers.ts) attributes those findings to the current declaration.

Compiler [installDressing](../../../compiler/src/internal/session/dressing/dressingProvider.ts) installs the pair once per provider and passes the bound functions into placement. The compiler owns record lifetime. Physics chooses the dependency boundaries. Geometry owns reduction. The implementation uses the same callback for every supplied cut.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. [registerGarmentWear](../../src/internal/dressing/registerGarmentWear.ts) makes two registrations and returns one context factory. Installing or binding the context performs zero reductions and zero solver calls. Each executed definition calls its provider once.
- Physical response: Reviewed and applied. The factory starts zero simulations. A worn execution invokes one supplied wear operation. The default [fitGarment](../../src/internal/garment-wear/fitGarment.ts) stops on preparation failure or calls draw, hang and finish in order. No second solve is introduced by registration.
- Coupling: Reviewed and applied. A wear key describes one active garment and its prescribed support and lower layers. No outer layer is a reaction source. A bearing key contains no garment and creates no response group.
- Collision pruning: Reviewed and inapplicable to registration. It visits zero boxes, triangles and winding queries. It forwards every obstacle in order. [wearGarment](../../src/internal/garment-wear/wearGarment.ts) raises those surfaces for the solver.
- Continuous clearance: Reviewed and inapplicable. Neither definition asserts separation over a time interval. No trajectory is sampled or truncated by the adapter.
- Contact and convergence: Reviewed and applied. The adapter adds zero iterations and changes no tolerance or impulse. The nested result retains failure, fallback positions and warning order for placement. A failed bearing or wear invocation that throws is not converted into a fit.
- Approximation: Reviewed and applied. [bearGarments](../../src/internal/dressing/bearGarments.ts) resolves seam rows before AutoMovieGeometryMeshReduction.reduce. It gathers three original coordinates per retained vertex without interpolation. [placeGarmentLayers](../../src/internal/dressing/placeGarmentLayers.ts) adds the supplied reduction allowance to the physical clearance. The adapter introduces zero coordinate rounding.
- Total cost: Reviewed and applied at the query boundary. For B bearing requests and W wear requests there are B+W key submissions. If b and w require execution, there are b reductions and w wear calls, saving B−b and W−w calls over direct evaluation. Each bearing execution produces 3V coordinates for V surviving vertices. A retained hit allocates no second solver workspace here. [register](../../../compiler/src/internal/records/register.ts) still reads the key and accounts for the record and result transfer. The counts do not imply a net decrease in compiler cost.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[registerGarmentWear](../../src/internal/dressing/registerGarmentWear.ts) closes over the installed solver and gives each context two query adapters. [register](../../../compiler/src/internal/records/register.ts) checks the context, reads the input, looks up the record and tracks the dependency. [createDatabase](../../../compiler/src/internal/records/createDatabase.ts) invalidates the session on close. The adapter holds no independent result cache.

A changed deviation enters the bearing key. An edit of the outer cut leaves the bearing and inner wear keys unchanged. A changed inner obstacle enters the next outer query in placement order. Undo can reuse a retained matching record or execute the original provider again. The nested answer contains no declaration ordinal, so [placeGarmentLayers](../../src/internal/dressing/placeGarmentLayers.ts) applies current ordinals even to prior findings. No valid query hit re-enters the registered physical callback. This reasoning concerns registry reuse of the two results, with no stepwise moving surface list in the adapter.

- satisfied: true
