# Physics contracts

## Ownership and demand

Use one solver per kind of matter across unrelated rigs and shapes. Take shapes, masses, joints, materials, contacts, loads, gravity and tolerances from the caller. Assign each degree of freedom to one solver. Couple only systems exchanging reactions. Keep prepared structures request-scoped without module caches or `WeakMap`.

Replace subject-specific logic. Callers compose public APIs. Add algorithms and optimizations at their owner and update callers.

Trace demand through checks and findings. Prove zero unused work and exercise the required case. Justify escalation from formulas to solves to simulation. Count nested starts and group sizes before and after coupling.

## Calculation, accuracy and efficiency

Cite the law, numerical method or data structure. For comparison, transfer or packaging state the invariant. Check conservation against loads, losses and exchanged reactions. Preserve active contacts. Enforce limits within the solve. Report assumptions, conflicts and shortfalls. Never accept an inversion, unresolved contact or exhausted search as success.

Evaluate closed forms directly. Certify bounds including binary64 error before pruning pairs. Check endpoints, grazing and intervening impacts without display rounding. Preserve pair, time, side and witness across splits and resumes. Count candidates, exact tests and rounds.

Require identical results and findings on equal inputs. Keep reordered parts and contacts within tolerance. Test public exports across rigs, shapes, axes and physical regimes. Rescale length, mass and time, distinguishing ratios from fixed distances.

Justify constants, tolerances and limits by source, unit, scale and outcome. Explain absent results.

Prove accuracy and [work bounds](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) together on the same path and inputs. Check results and ordered findings independently. Bound error including rounding by the requested or observable tolerance.

Compare [total work](../../../../../.agents/skills/optimization/work.md#method) including preparation and fallback. Show what simpler formulas or [approximations](../../../../../.agents/skills/optimization/accuracy.md#approximate) save or why they cost as much or miss tolerance. Test that ordinary inputs skip unnecessary precision.

Prepare once per distinct input, share across readers and recompute only affected spans. Compare edits with fresh results. Count evaluations, copies and storage at N and 2N.
