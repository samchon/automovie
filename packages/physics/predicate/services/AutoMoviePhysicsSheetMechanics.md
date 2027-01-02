# src/services/AutoMoviePhysicsSheetMechanics.ts#AutoMoviePhysicsSheetMechanics.cellLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cellLength` forwards the caller's bending stiffness, distributed/carried masses, panel forms, gravity, optional hold geometry and optional motion-accuracy bounds to `src/internal/sheet-mechanics/sheetCellLength.ts#sheetCellLength`. It returns a material mesh cell diameter capped by the bending length, with `bendingLength` field, findings for invalid inputs and an undecided warning for estimates without declared motion bounds. All values come from the caller; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. With declared accuracy bounds, the request size depends on panel extents, hold breadth, loads and bending length; without them it estimates strip/grid spacing. Zero stiffness returns zero without mesh division; invalid load/panel/gravity/hold inputs return findings before sizing; no corner is read on the diameter path.
- Animation separation: Reviewed and applied. Sizing reads static/declared geometry and motion bounds only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One sheet/hold configuration is sized in its declared frame; no moving carrier is re-simulated.
- Clearance pruning: Reviewed and inapplicable. No collision pairs, broadphase or winding queries run; only panel area/extent and hold measures are read.
- Continuous clearance: Reviewed and inapplicable. The operation returns a mesh resolution bound, not a surface separation verdict.
- Geometric refinement: Reviewed and applied to sizing bounds. The diameter caps at half the gravito-elastic bending length; with `accuracy`, it resolves the position-limit tolerance from panel area/breadth and reports `undecided` if no positive diameter can be certified. Without `accuracy`, it produces a 0.5%-target strip estimate and flags every positive spacing with an undecided warning because no displacement bound is promised.
- Approximation: Reviewed and applied with stated limits. Declared-motion path uses conservative bounds over panels/hold/loads; estimate path uses strip equations, sharpest corner up to right angle, load depth and hold moments; 30-degree/depth bounds and `11g`/`g` hold-leaving offsets are documented, while uneven depth, partial/slanted holds, concentrated loads and swinging sheets are explicitly outside the proven estimate and flagged.
- Total cost: Reviewed and applied. One pass over panel forms computes areas/extents and one cube root for bending length; optional hold/depth calculations use supplied section/interval aggregates without per-cell loops; no mesh arrays are allocated and only returned result/findings are built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads only supplied props and computes directly per call; no data is retained, so edit/undo resolves fresh dimensions/findings. No hierarchy or cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsSheetMechanics.ts#AutoMoviePhysicsSheetMechanics.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`density` forwards bare mass, spread mass, rest points and triangle indices to `src/internal/sheet-mechanics/sheetDensity.ts#sheetDensity`. It returns kilograms per square metre `(mass + spread) / totalArea`, with findings for negative loads, invalid triangles/points or zero total area. Inputs are caller mesh/load data; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Negative loads or invalid surface return findings; triangle areas are summed once over the index list; no intermediate per-triangle allocations.
- Animation separation: Reviewed and applied. Static area-density calculation; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One surface frame with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No collision pair or winding query runs.
- Continuous clearance: Reviewed and inapplicable. Static property.
- Geometric refinement: Reviewed and inapplicable. No iterative solve; triangle area evaluation is direct.
- Approximation: Reviewed and applied. Area is summed in declared triangle order using Geometry's triangle area operation; a zero/representable-nonpositive area is refused with a finding, and negative loads are refused instead of estimated.
- Total cost: Reviewed and applied. O(points + triangles) one pass reading shared point coordinates; no list of triangle normals or hierarchy is built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads supplied mesh and mass values and retains nothing; edit/undo returns fresh density/findings, no cache exists.

- satisfied: true
