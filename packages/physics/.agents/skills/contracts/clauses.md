# Physics contracts

## Ownership and demand

Define one stateless service per file in `src/services/` with no query registration. Locate dependency faults by file and line.

Use one solver per kind of matter across unrelated rigs and shapes. Take shapes, masses, joints, materials, contacts, loads, gravity and tolerances from the caller. Assign each degree of freedom to one solver, couple only systems exchanging reactions, and skip simulation when a declared path, cycle, lag or closed form suffices.

## Calculation, accuracy and efficiency

Cite the physical law, numerical method or data structure and state comparison, transfer and packaging invariants. Check conservation against loads, losses and exchanged reactions, preserve active contacts and enforce limits during solving. Report assumptions, conflicts and shortfalls, and never report success for inversion, unresolved contact or exhausted search.

Evaluate closed forms directly, certify outward-rounded binary64 bounds before pruning pairs, and refine only ambiguous spans without display rounding. Check endpoints, grazing and intervening impacts while preserving pair, time, side and witness across splits and resumes. Count candidate pairs, broadphase visits, exact tests, solver rounds and simulation starts.

Test public exports across rigs, shapes, axes and physical regimes. Require identical results and findings for equal inputs and agreement within tolerance after reordering parts or contacts. Rescale length, mass and time, distinguishing ratios from fixed distances.

## Reuse and preparation

Use shared Geometry spatial queries directly and prepare collision, clearance, winding and solver structures once per relevant dependency change within a request without mandating preparation avoidable by a closed form. Serve repeated queries across times or steps directly without per-frame reconstruction, scene-key serialization, repeated searches for held pairs or hidden global caches including `WeakMap`.

Skip unchanged coupled islands, spans or pairs across edits and reverts with zero rebuilds on unchanged reads, while preserving demanded preparation, outputs and findings. Release request-scoped structures and retained pair maps when the query or simulation ends.
