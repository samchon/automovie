# src/services/AutoMoviePhysicsClearance.ts#AutoMoviePhysicsClearance.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the caller's prepared bodies and pair definitions to `src/internal/clearance/prepareClearanceQuery.ts#prepareClearanceQuery` and returns a reader that accepts poses in link order, an optional cutoff distance and an optional selection of pair indices. Physics owns pair fault checking, selection ordering and clearance reading; the caller supplies immutable prepared bodies, pairs and poses. The reader answers independent readings and findings in selected order; no branch names a subject.

The reader is a one-pose clearance query over caller-supplied shapes; it constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Preparation captures the pair list once; each read validates places once and searches only the selected pairs, with repeated indices counted separately but searched once per distinct index at that pose. Omitted selection reads all pairs.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated; the reader writes fresh witnesses and findings into its return value.
- Relative-frame coupling: Reviewed and inapplicable. All links are placed by the caller's single pose array; no carrier motion is re-simulated and pairs are read independently.
- Clearance pruning: Reviewed and applied. The prepared reader uses the bodies' prepared balls and trees; `src/internal/clearance/readClearances.ts#readClearances` skips a pair when its outward ball lower bound exceeds the cutoff, and gathered solid lists are shared by identity within the read. Winding is used only when a closed solid requires containment.
- Continuous clearance: Reviewed and inapplicable. The reader answers one supplied pose and makes no interval claim.
- Geometric refinement: Reviewed and applied. Surface searches use bounded rounds and report an undecided warning when tolerance is not met; a certified projection keeps its sign where witnesses round together, and exhausted search never becomes a clear verdict.
- Approximation: Reviewed and applied. Returned `near` and `far` enclose the true signed clearance with outward rounding; `exact` is true only within the prism and rounding allowances of the preparation. A cylinder is represented by an enclosing outward-padded prism, and grounds of heights carry their rounding allowance.
- Total cost: Reviewed and applied. P usable pairs with M above the cutoff cost P ball checks and M narrow readings; skipped pairs read no vertices. Distinct solid lists among needed links are gathered once, provisional row records become final witnesses, and repeated calls reuse the same prepared bodies, readers and workspace instead of rebuilding them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareClearanceQuery` copies the pair definitions and retains the caller's prepared bodies by reference for the reader's lifetime; the bodies must stay immutable as documented. Each read creates independent witness vectors and findings, copies the caller's places only for the duration of the read (released in `finally`), and uses the prepared trees and cores without rebuilding. No pose, distance or finding is retained between reads and no global cache exists.

- satisfied: true
