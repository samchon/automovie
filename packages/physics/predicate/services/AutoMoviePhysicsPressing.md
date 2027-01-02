# src/services/AutoMoviePhysicsPressing.ts#AutoMoviePhysicsPressing.press

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`press` forwards the caller's two material declarations, normal force and contact area to `src/internal/loose-simulation/pressMaterials.ts#pressMaterials`. It returns each side's pressed depth and permanent stay depth in material order, with a warning for an unstated material and for load beyond the measured rows. All material rows/values, force and area come from the caller; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each side is read once; a rigid side (no rows, no compliance) returns zero depth; no pressure rows uses compliance only, and a side with neither gives zero depth with a warning.
- Animation separation: Reviewed and applied. Static pressure-depth reading only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Two material sides are combined at one contact pressure; no coupling group or carrier motion exists.
- Clearance pruning: Reviewed and inapplicable. No collision pairs or spatial queries run.
- Continuous clearance: Reviewed and inapplicable. One static load state is evaluated.
- Geometric refinement: Reviewed and inapplicable. Pressure interpolation uses piecewise-linear rows directly with no iterative root solve.
- Approximation: Reviewed and applied. Depth is linear between measured rows and continues with the last segment's slope up to the maximum compression cap, reported when the load exceeds the last row; a material without rows uses its declared compliance up to max compression, and every assumption/overflow is flagged.
- Total cost: Reviewed and applied. O(rows) lookup per side using binary/linear row search; no table preparation, allocations only result/findings; depth pair cost constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads only the supplied materials, force and area; no state survives return and no cache exists. Edit/undo resolves fresh depths.

- satisfied: true
