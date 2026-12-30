# src/services/AutoMoviePhysicsSheetMechanics.ts#AutoMoviePhysicsSheetMechanics.cellLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Trace the most restrictive of several material forms to the selected length. Change which form limits it, then restore and compare against a fresh calculation.

Requested result: half the gravito-elastic bending length in metres (giving two cells per fold) for a thin sheet loaded by bare mass `mass` and carried mass `carried` over panel forms `forms` under `gravity`, owned by Physics (`AutoMoviePhysicsSheetMechanics.cellLength` in `src/services/AutoMoviePhysicsSheetMechanics.ts`).

Physics validates non-negative `bend`/`mass`/`carried`, positive `mass + carried`, positive `gravity`, non-empty `forms`, and positive `form.area` (throwing `RangeError` while preserving the plain numeric consumer contract), computes the loaded areal mass density `(mass + carried) / area` from the panels' rest areas, and delegates the shared bending cell-length formula to `@automovie/geometry` (`AutoMovieGeometrySheetMeshOperations.bendingCellLength`), with no subject-specific branches or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsSheetMechanics.test.ts` passed (`4/4`, single-pass panel area loop reading each panel once at `8/16`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Sums `form.area` once over `forms` (`O(F)`) with inline `RangeError` guards on invalid inputs and evaluates `bendingCellLength` directly with zero unused work (`src/services/AutoMoviePhysicsSheetMechanics.test.ts` `4/4` passed).
- Physical response: Reviewed and inapplicable. Closed-form sheet discretization scale with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single sheet property with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Static rest-mesh sizing rule with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form calculation with zero solver rounds.
- Approximation: Reviewed and applied. Exact half gravito-elastic bending length for uniform areal load `(mass + carried) / area` via `AutoMovieGeometrySheetMeshOperations.bendingCellLength`, refusing non-positive `area`, `mass + carried`, `gravity`, or negative inputs via `RangeError`.
- Total cost: Reviewed and applied. Runs one `O(F)` scalar loop over `forms` and one O(1) `bendingCellLength` call with zero heap allocations, meeting the `O(F)` lower bound (`src/services/AutoMoviePhysicsSheetMechanics.test.ts` `4/4` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `cellLength` runs once per rest-sheet discretization setup in `O(F)` with zero allocations and reuses `@automovie/geometry`'s `bendingCellLength` without duplicating the formula.

No global caches exist, and `src/services/AutoMoviePhysicsSheetMechanics.test.ts` (`4/4`) verifies `reads each panel area once and matches fresh sizing after a panel edit and restore` (one read per panel at `8/16`) and `restores density after changing and collapsing the same rest triangle` against fresh `structuredClone(sheet)`.

- satisfied: false

# src/services/AutoMoviePhysicsSheetMechanics.ts#AutoMoviePhysicsSheetMechanics.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check conservation of sheet mass under an area edit. Include Geometry’s area pass and the caller’s handling of a degenerate sheet in the work accounting.

Requested result: areal mass density `(mass + spread) / area` in kg/m^2 of a triangulated sheet mesh excluding concentrated point loads, owned by Physics (`AutoMoviePhysicsSheetMechanics.density` in `src/services/AutoMoviePhysicsSheetMechanics.ts`).

Physics validates non-negative `mass`/`spread` and positive triangulated area (throwing `RangeError` while preserving the plain numeric consumer contract), computes the total distributed mass `mass + spread`, and delegates pure triangle-mesh area summation to Geometry (`AutoMovieGeometrySheetMeshOperations.measureSheetArea`), honoring the Geometry-vs-Physics ownership boundary with no subject-specific branches or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsSheetMechanics.test.ts` passed (`4/4`, single-pass panel area loop reading each panel once at `8/16`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Computes only `mass + spread` divided by the triangulated sheet area in `O(T)` (`T = triangles.length / 3`) with inline `RangeError` guards and zero unused calculations (`src/services/AutoMoviePhysicsSheetMechanics.test.ts` `4/4` passed).
- Physical response: Reviewed and inapplicable. Static sheet mass-density ratio with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single sheet property with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial tests exist.
- Continuous clearance: Reviewed and inapplicable. Static rest triangulation area with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form summation and division with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact ratio of total distributed mass over exact sum of triangle areas, refusing degenerate zero-area triangulations and negative masses via `RangeError`.
- Total cost: Reviewed and applied. Performs one `O(T)` area pass in Geometry plus one addition and one division with zero Physics heap allocations, matching the `O(T)` lower bound (`src/services/AutoMoviePhysicsSheetMechanics.test.ts` `4/4` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `density` runs once on a joined rest triangulation and delegates surface-area measurement cleanly to Geometry without duplicating triangle-area math.

No global caches exist, and `src/services/AutoMoviePhysicsSheetMechanics.test.ts` (`4/4`) verifies `reads each panel area once and matches fresh sizing after a panel edit and restore` (one read per panel at `8/16`) and `restores density after changing and collapsing the same rest triangle` against fresh `structuredClone(sheet)`.

- satisfied: false
