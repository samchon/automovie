# src/garment/prepareDressingCoverage.ts#prepareDressingCoverage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareDressingCoverage](../../src/garment/prepareDressingCoverage.ts) returns a reader for posed skin and garment coordinates. [createCoverageReader](../../src/internal/dressing/createCoverageReader.ts) matches each region to layer names, clips its required patches in material coordinates and measures their area in the pose. Its measure function refuses invalid standoff, incompatible buffers, missing layers and degenerate faces in region order. The caller receives required, uncovered and unresolved areas. covered names contributors and bare describes a failure. No subject-specific dimensions enter the decision.

Geometry owns triangle operations and hierarchy construction. Physics owns standoff, bridge eligibility and the coverage decision. [prepareHumanOutfitFinish](../../../human/src/executable/capture/outfit/prepareHumanOutfitFinish.ts) uses the reader for supplied poses. [createDressingFit](../../src/internal/dressing/createDressingFit.ts) uses the same implementation for physical and rounded surfaces. Neither operation constructs a motion schedule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. [createCoverageReader](../../src/internal/dressing/createCoverageReader.ts) matches L layers against R regions in RL membership queries. No regions give zero neutral triangle reads. A selected set keeps a face when at least one of its three rows belongs to that set.
- Physical response: Reviewed and inapplicable. Both surfaces are prescribed. No force, integration or settlement starts.
- Coupling: Reviewed and applied. There are zero dynamic groups. Eligible panels contribute to the same remaining mask. [GarmentCoverageMask](../../src/internal/dressing/GarmentCoverageMask.ts) removes a covered patch before considering another cover, so overlapping contributions cannot be summed twice.
- Collision pruning: Reviewed and partly applied. For a required face and a panel of F triangles, candidatesInBox visits at most all hierarchy nodes and returns at most F candidates in ordinal order. prismBounds adds the maximum standoff times a normal error estimate to 64 machine epsilons times the coordinate scale. A direction estimate of at least one or an overflowing scale selects the distance search. A second projection pass can use hollow depth. Neither pass needs winding.
- Continuous clearance: Reviewed and inapplicable. The inputs specify a single draw, without an interval or speed bounds.
- Contact and convergence: Reviewed and inapplicable to dynamics. There are zero contact rounds. [garmentProjection](../../src/internal/dressing/garmentProjection.ts) supplies inner and possible cuts. The reader reports remaining possible area separately and requires both uncovered and unresolved area to be zero.
- Approximation: Reviewed and incomplete. For maximum absolute edge component A and computed cross magnitude C, the direction estimate is 4(2⁻⁴⁴ A² + 16 times the smallest positive binary64 value)/C. Normalization can amplify a vector error by twice the reciprocal magnitude. The [nearly parallel control](../../src/internal/dressing/measureDressingCoverage.test.ts) uses a cross magnitude of 2⁻⁵² and closed standoff limits. The estimate across all scales and the fallback remain unverified.
- Total cost: Reviewed and partly applied. For K valid reads of one selected skin triangle and one nondegenerate panel of F faces, triangle reads nine neutral coordinates once and nine posed coordinates per read. A single base split replaces K splits. Each draw still reads 9F panel coordinates. A hit compares the current coordinates with 9F retained numbers and avoids a refit. One reached layer retains the last valid hierarchy and corner arrays, sharing corners between them. Each cached directly covered face retains nine posed numbers and a reference to panel versions. A changed draw can hold the old and new hierarchies together. Allocation, peak retention and net savings remain unmeasured.

The normal bound and the full cost of unchanged draws remain open in [createCoverageReader](../../src/internal/dressing/createCoverageReader.ts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[createCoverageReader](../../src/internal/dressing/createCoverageReader.ts) builds the eligibility lists at binding. The first eligible draw that passes preflight calls prepareNeutral. An exception clears partial entries before retry. Each reached panel retains a base split and one valid posed refit. The reader compares all nine corner values per triangle, including changes in the same buffer. An invalid refit leaves the last valid version intact.

The first valid read still performs invariant preparation. Binding and incompatible draws must leave neutral coordinates unread under the existing controls. A complete direct cover can skip clipping only with an unchanged posed face, matching panel versions and no contributor callback. Hollow depth and incomplete coverage still require fresh work. The [direct coverage and retry controls](../../src/internal/dressing/measureDressingCoverage.test.ts) distinguish these cases. Zero first-read preparation remains unresolved and revised work counts are unverified.

- satisfied: false
