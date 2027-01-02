# src/garment/prepareDressingCoverage.ts#prepareDressingCoverage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareDressingCoverage` forwards the wearer, placed layers, coverage requirements and optional selected vertex set to `src/internal/dressing/createCoverageReader.ts#createCoverageReader`. The returned reader takes posed skin, layer buffers, optional contributor and bare-region callbacks and a work observer, and reports required, uncovered and unresolved areas for each region. It matches eligible layers by region name, clips neutral triangles into ordered rational patch templates, projects posed faces onto cloth triangles and measures the covered area. All dimensions come from caller inputs; no branch names a subject.

Physics owns standoff, bridge eligibility and coverage decisions; Geometry supplies mesh hierarchy, triangle geometry and finite binary64 grid operations through its public root. The operation prepares a geometric coverage reader and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Eligibility is computed once per region from the layer names. No regions return before reading any neutral triangle; a selected vertex set skips a face unless at least one of its three rows is selected; empty panels reuse one empty hierarchy; `candidatesInBox` and `candidates` return candidates in ordinal order.
- Animation separation: Reviewed and applied. Both surfaces are prescribed coordinates; no dynamics simulation starts, no pose is overridden, and no supplied curve, timing or attachment is mutated on success or failure.
- Relative-frame coupling: Reviewed and applied. There are zero dynamic groups; eligible panels contribute to one shared remaining `GarmentCoverageMask`, and `src/internal/dressing/GarmentCoverageMask.ts` removes covered patches before other layers are considered so overlapping contributions are not counted twice.
- Clearance pruning: Reviewed and applied. `prismBounds` in `src/internal/dressing/createCoverageReader.ts` computes outward-rounded extruded ray-prism bounds using `AutoMovieGeometryBinary64Operations.signedProductLower`, `signedProductUpper`, `src/internal/clearance/lowerSum.ts#lowerSum`, `src/internal/clearance/upperSum.ts#upperSum`, and `src/internal/clearance/upperProduct.ts#upperProduct` for `maximum * directionError`, and `candidatesInBox` tests exact binary64 endpoint `overlaps` with zero rounding arithmetic. When `directionError >= 1` or any bound overflows, `prismBounds` returns null and falls back to `candidates`, whose `near` check compares outward-rounded gap lower bounds via `lowerSum` against `maximum` (and `upperSum(maximum, extra)` across hollows). The hollow support scan (`hollow`) likewise rejects distant skin rows using `lowerSum` on X, then Y, then Z, and `touches` uses `lowerSum`/`upperSum` with exact witness fallback. The hierarchy walk visits at most all nodes and returns at most F candidates for a panel of F triangles; no winding query runs.
- Continuous clearance: Reviewed and inapplicable. Inputs specify one draw or pose without an interval or motion bound.
- Geometric refinement: Reviewed and inapplicable to time refinement. There are zero contact rounds. `src/internal/dressing/garmentProjection.ts#garmentProjection` produces inner and possible rational planes; the reader reports remaining possible area separately and requires uncovered and unresolved areas to be zero. Nonfinite area or unrepresentable area fractions refuse the region.
- Approximation: Reviewed and applied. Projection uses exact rational arithmetic on a common dyadic grid and keeps uncertain strips in `possible`; hollow depth extends the standoff by the measured hollow depth, and broadphase bounds round outward via `upperSum(maximum, extra)`, `prismBounds`, and `near`.
- Total cost: Reviewed and applied. For K valid reads of one selected triangle against a panel of F faces, nine neutral coordinates are read once and nine posed coordinates per read; one base split replaces K splits; an unchanged direct cover reuses its area and panel versions without refitting, and empty panels reuse one reader-local empty hierarchy. Each changed draw reads 9F panel coordinates once. A reached layer retains one base hierarchy until its first valid refit and one valid posed refit; each direct cover retains nine posed numbers and version tokens.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`createCoverageReader` computes per-region layer eligibility once at construction and defers `prepareNeutral` and per-layer `buildBaseHierarchy` to the first valid draw so invalid draws (incompatible buffers or invalid standoff) and unrequested layers pay zero geometry work and the caller's `work` observer accounts for and caps neutral and base-hierarchy construction atomically (clearing partial entries on refusal). Once prepared on the first valid draw, `ready` prevents any repeat neutral sweep, `last[layer]` retains the refitted hierarchy so no base split is rebuilt on subsequent poses, edits or undo (only changed faces refit in place, and unchanged panels or direct covers reuse prior results directly), and empty panels reuse a single reader-local empty hierarchy. Invalid refits leave the previous valid `last[layer]` intact; all masks, hierarchies and refits are reader-scoped with no global cache.

- satisfied: true
