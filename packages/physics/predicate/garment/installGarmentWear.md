# src/garment/installGarmentWear.ts#installGarmentWear

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`installGarmentWear` forwards the compiler registry and garment solver to `src/internal/dressing/registerGarmentWear.ts#registerGarmentWear` and returns a context-bound factory exposing `bear` and `solver`. The factory registers `human.bearing`, which invokes `src/internal/dressing/bearGarments.ts#bearGarments` on the supplied wearer and deviation, and `human.worn`, which invokes the supplied `solver.wear` on the cut, support, left axis and ordered lower obstacles. Other solver methods pass through unchanged. Inputs belong to the caller and no branch names a subject.

Physics owns the dependency boundaries and adapters; the registry owns record lookup, dependency tracking and invalidation contracts. Geometry owns wearer reduction through its public root.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Registration creates two query definitions and one factory; installing or binding performs zero reductions and zero solver calls. Each executed bearing request runs `bearGarments` once and each executed worn request runs the supplied `solver.wear` once.
- Animation separation: Reviewed and applied. No dynamics simulation starts in the adapter, no authored pose is overridden, and no supplied curve, timing or attachment is mutated. Success and failure inputs are forwarded unchanged; a thrown invocation is not converted into a fit.
- Relative-frame coupling: Reviewed and applied. A bearing key depends only on wearer and deviation and forms no response group; a wear key depends only on one cut, its support and ordered lower obstacles, with no reaction from an outer layer to an inner one. For B bearing and W wear requests there are B+W independent bindings and no coupled group.
- Clearance pruning: Reviewed and inapplicable. Registration visits zero boxes, triangles or winding queries and forwards all supplied obstacles in order.
- Continuous clearance: Reviewed and inapplicable. Neither query definition asserts separation over a time interval.
- Geometric refinement: Reviewed and inapplicable. The adapter adds zero solver iterations and changes no tolerance or impulse; nested failure, fallback positions and warning order are retained.
- Approximation: Reviewed and applied. `bearGarments` resolves seam rows before reduction and gathers three original coordinates per retained vertex without interpolation; the adapter adds no coordinate rounding.
- Total cost: Reviewed and applied at the query boundary. For B bearing and W wear requests there are B+W key insertions; if b and w execute, there are b reductions and w wear calls, saving B-b and W-w direct calls. A bearing execution produces 3V coordinates for V retained vertices; registration allocates only the two adapters and the returned factory.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The adapter closes over the supplied registry and solver and holds no independent result cache. A changed deviation enters the bearing key, an edit of an outer cut leaves bearing and inner wear keys unchanged, a changed inner obstacle enters the next outer query through placement order, and undo can reuse a retained matching record or re-execute the provider through the registry contract. No moving surface list or global state is stored here.

- satisfied: true
