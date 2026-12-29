# Physics contracts

## Ownership and demand

Define one stateless service per file in `src/services/` with no query registration. Locate dependency faults by file and line.

Use one solver per kind of matter across unrelated rigs and shapes. Take shapes, masses, joints, materials, contacts, loads, gravity and tolerances from the caller. Assign each degree of freedom to one solver, couple only systems exchanging reactions, and skip simulation when a declared path, cycle, lag or closed form suffices.

## Calculation, accuracy and efficiency

Cite the physical law, numerical method or data structure and state comparison, transfer and packaging invariants. Check conservation against loads, losses and exchanged reactions, preserve active contacts and enforce limits during solving. Report assumptions, conflicts and shortfalls, and never report success for inversion, unresolved contact or exhausted search.

Evaluate closed forms directly, certify outward-rounded binary64 bounds before pruning pairs, and refine only ambiguous spans without display rounding. Check endpoints, grazing and intervening impacts while preserving pair, time, side and witness across splits and resumes. Reuse preparation only within a request and skip unchanged islands or spans across edits and reverts.

Test public exports across rigs, shapes, axes and physical regimes. Require identical results and findings for equal inputs and agreement within tolerance after reordering parts or contacts. Rescale length, mass and time, distinguishing ratios from fixed distances.
