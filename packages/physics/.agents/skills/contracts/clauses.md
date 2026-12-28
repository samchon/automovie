# Physics contracts

## Ownership and demand

Define one stateless service per file in `src/services/`. Register no queries. Locate dependency faults by file and line.

Use one solver per kind of matter across unrelated rigs and shapes. Take shapes, masses, joints, materials, contacts, loads, gravity and tolerances from the caller. Assign each degree of freedom to one solver. Couple only systems exchanging reactions.

## Calculation, accuracy and efficiency

Cite the law, numerical method or data structure. State comparison, transfer and packaging invariants. Check conservation against loads, losses and exchanged reactions. Preserve active contacts and enforce limits during solving. Report assumptions, conflicts and shortfalls. Never report success for inversion, unresolved contact or exhausted search.

Evaluate closed forms directly. Certify bounds including binary64 error before pruning pairs. Check endpoints, grazing and intervening impacts without display rounding. Preserve pair, time, side and witness across splits and resumes. Reuse preparation only within a request. Count candidates, exact tests and rounds.

Test public exports across rigs, shapes, axes and physical regimes. Require identical results and findings for equal inputs and agreement within tolerance after reordering parts or contacts. Rescale length, mass and time, distinguishing ratios from fixed distances.
