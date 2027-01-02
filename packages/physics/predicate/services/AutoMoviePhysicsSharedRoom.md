# src/services/AutoMoviePhysicsSharedRoom.ts#AutoMoviePhysicsSharedRoom.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`judge` forwards the caller's two judged surfaces with labels/only selections, optional give depth, present allowances, tolerance and probe budget to `src/internal/shared-room/judgeSharedRoom.ts#judgeSharedRoom`. It returns a shared verdict with witness point, ball depth, allowed depth and permitted flag, or an unshared verdict with reason none/open/budget/unsupported and `tests` spent. Inputs are all caller-supplied; Physics owns the room/witness search; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The search witnesses common interior depth above give plus tolerance; labels filter allowed regions. A pair with zero budget or open surface returns unsupported/no shared without geometry; `tests` count feature sections, nearest-triangle/inside probes and cuts up to the budget. Checking exact equal bodies overrides edge-only crossing because room itself is sought.
- Animation separation: Reviewed and applied. Surfaces and allowances are prescribed at one moment; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Both surfaces are supplied in world coordinates with their own frames; the query compares them at the supplied arrangement and re-simulates no carrier or attachment.
- Clearance pruning: Reviewed and applied. `listRoomFeatures` descends triangle trees and accepts only features/corners inside the widened query box; boxes larger than the search distance prune branches, and section clipping rejects outside room. Feature-count probes are bounded by `budget`; winding/inside checks occur only where closed-surface labeling requires them.
- Continuous clearance: Reviewed and inapplicable. One supplied pose is judged; no time interval or swept motion is asserted.
- Geometric refinement: Reviewed and applied. Cell decomposition over room features runs in four descending widths so coarser unresolved cells pass to the next width only; label search halves a piece at most eight times. When faces cannot establish normals/width or tolerance/vertex error dominates, the result is `open`; budget exhaustion returns `budget`, never `shared`/`none` without proof.
- Approximation: Reviewed and applied. Query boxes are widened by tolerance/rounding margin; face sections start below the limit by the larger of 2^-17 of search distance and 64 coordinate grains, and a witness is reported only when an interior ball of claimed depth is certified. Open surfaces report unsupported, and near-border/near-limit cases return open rather than a false verdict.
- Total cost: Reviewed and applied. Work is measured in `tests` bounded by caller `budget`; feature lists descend only surviving boxes, coarser cells that establish separation do not recurse, and a shared witness stops further search where permitted. No triangle pair list of the full surfaces is built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The query owns its tree traversal scratch, feature lists and cell state per call and releases them on return; no state is retained between calls. Prepared surface shapes are caller-owned and read-only; no cache survives and no global state exists.

- satisfied: true
