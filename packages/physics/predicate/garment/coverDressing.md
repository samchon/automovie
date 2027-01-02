# src/garment/coverDressing.ts#coverDressing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`coverDressing` forwards the caller's neutral wearer, declared layers, placed layers, coverage, vertex selection, optional solver and work observer to `src/internal/dressing/evaluateDressing.ts#evaluateDressing`. The operation evaluates the neutral fit once, returns the fit report, the placed or updated drawable surfaces, and the layer contributors for each covered skin triangle. All inputs come from the caller, and no branch names a garment, wearer or subject.

Physics owns fit admission and coverage evaluation; Geometry supplies mesh, reduction and garment helpers through its public root. The operation constructs no animation schedule, curve or time-stepping simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `evaluateDressing` calls the binding update once at the neutral skin with `touching` false, collects each contributing layer name once per triangle in a map of sets, and skips replacement mesh copies when the report fails. Without coverage requirements, no coverage reader is created; separated lower layers and a separated wearer body are pruned before narrowphase.
- Animation separation: Reviewed and applied. The neutral draw evaluates the supplied rest pose only; no dynamics simulation starts, no authored pose is overridden, and no supplied curve, timing or attachment is mutated on success or failure.
- Relative-frame coupling: Reviewed and applied. The L placed surfaces are prescribed and there is no dynamic reaction group. Each layer relates only to lower layers in placement order, with at most L(L-1)/2 directed lower-layer relations and L groups of one layer.
- Clearance pruning: Reviewed and applied. The neutral fit path in `src/internal/dressing/createDressingFit.ts#createDressingFit` prunes lower and body boxes with outward-rounded `src/internal/dressing/separated.ts#separated` (`lowerSum`), `src/internal/dressing/upperMidpoint.ts#upperMidpoint`, and `src/internal/clearance/upperHalf.ts#upperHalf`, omitting separated lower layers and a separated wearer body from `solver.prepareClearance` while retaining the drawn-box pass when binary32 rounding alters membership. The coverage path in `src/internal/dressing/createCoverageReader.ts#createCoverageReader` prunes cloth candidates using outward-rounded `prismBounds` (`signedProductLower`, `signedProductUpper`, `lowerSum`, `upperSum`, `upperProduct`) with exact binary64 endpoint `overlaps`, and outward-rounded `near` (`lowerSum`) with `upperSum(maximum, extra)` for hollow standoffs. Winding is evaluated only inside the supplied solver or `src/internal/dressing/branchClearance.ts#branchClearance` for closed obstacles inside their boxes.
- Continuous clearance: Reviewed and inapplicable. The operation evaluates one neutral pose, with no time interval and no motion bound.
- Geometric refinement: Reviewed and applied. There are zero solver rounds in the neutral path; a failed clearance or unresolved coverage area makes the report unsuccessful, and rejected region findings are emitted in declaration order with available face detail.
- Approximation: Reviewed and applied. Physical coverage is evaluated first and only a successful physical result with changed binary32 coordinates triggers a second coverage pass, so rounded membership cannot replace a failed physical fit. Both clearance and coverage broadphase exclusions are bounded outward in binary64.
- Total cost: Reviewed and applied. For B bound layers and N coordinate components, `evaluateDressing` reserves B binary32 buffers and releases them in reverse order in `finally`, including after a reservation failure. Contributing names appear at most once per triangle, failed reports copy no replacement surfaces, successful replacement copies changed layer positions and bounds once, and both clearance and coverage prune separated boxes outward in O(1) per pair.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`coverDressing` is a single-shot neutral-pose evaluation: the output buffers, contributor map, face descriptions, binding and findings belong to one call, and buffer reservations release in `finally`. Because `evaluateDressing` evaluates only the neutral rest pose (`zeroDelta`), sewn deformation carrier binding (`prepareCarrying`, `carrier.bind`) is never triggered (zero wasted deformation preparation). The single binding supplies both physical and draw representations; inside `src/internal/dressing/createCoverageReader.ts#createCoverageReader`, neutral templates and per-layer base hierarchies are prepared once on the first valid coverage pass under the caller's `work` observer and reused with zero neutral sweeps and zero base-hierarchy rebuilds when binary32 rounding triggers a second coverage pass on `buffers`. Contributor callbacks disable cached report reuse so every covered triangle callback fires, and no global cache exists.

- satisfied: true
