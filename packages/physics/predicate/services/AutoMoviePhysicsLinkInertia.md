# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.atRest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Trace empty and filled contents to the combined link tensor. Check that a fill edit and undo reproduce both the value and the ordered findings.

Requested result: list of mass-property part contributions (`readonly IAutoMovieCombinePhysicalMassProperties.IPart[]`) representing a fillable room's rest contents in model coordinates, owned by Physics (`AutoMoviePhysicsLinkInertia.atRest` delegating to `src/internal/link-inertia/contentsAtRest.ts`).

The output derives directly from `fill.share`, `fill.channels`, `fill.rows`, and `rests`, linearly interpolating the extensive mass and principal moments of adjacent bracketing fill rows before downstream parallel-axis combination so each fraction retains its own centre and axes. No subject-specific branches, static geometry queries, or kinematics scheduling appear. Full unit suites `src/internal/link-inertia/contentsAtRest.test.ts` (`3/3`) and `src/services/AutoMoviePhysicsLinkInertia.test.ts` (`8/8`) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `contentsAtRest.ts` (`3/3` in `contentsAtRest.test.ts` and `8/8` in `AutoMoviePhysicsLinkInertia.test.ts` passed): guards empty `rows` returning `[]`, computes `full` in one pass over `channels`, uses `O(log R)` binary upper-bound search over sorted fill rows (`reads <= 12` at `64/128` rows, handling coincident shares cleanly), returns the single clamping or exact-knot row without scaling when `next <= 0`, `way === 0`, or `way === 1`, and scales only the two bracketing rows when strictly between knots.
- Physical response: Reviewed and inapplicable. Static rest-mass interpolation rule with zero simulation starts.
- Coupling: Reviewed and inapplicable. Computes rest-mass contributions for one room independently of other bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Static rest-pose lookup with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form linear interpolation with zero solver rounds.
- Approximation: Reviewed and applied. Linearly interpolates extensive mass and principal moments between bracketing fill rows while preserving each row's centre of mass and rotation for exact subsequent parallel-axis shifting, guarding empty `rows` and coincident shares (`3/3` passed).
- Total cost: Reviewed and applied in `contentsAtRest.ts` (`3/3` in `contentsAtRest.test.ts` and `8/8` in `AutoMoviePhysicsLinkInertia.test.ts` passed): `O(C + log R)` with logarithmic row reads (`<= 12` at `64/128` rows vs linear `O(R)` scan), at most two scaled part allocations when interpolating, and zero part copies at knots or clamps.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `atRest` is called once per rest-pose setup for a room and requires no persistent hierarchy or cache, with no duplicate calculations or global caches. `src/internal/link-inertia/contentsAtRest.test.ts` (`3/3`) verifies `locates fill rows by binary search, guards empty tables and restores after edits` against fresh `structuredClone` inputs.

- satisfied: false

# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare the centre and all six tensor entries after a translation and a mass edit against independent parallel-axis sums. Include the full component scan.

Requested result: composite rigid-body mass, centre of mass, principal-frame moments, and off-diagonal inertia products (`IAutoMovieRigMass`) for rigid sub-parts stated in one common frame, owned by Physics (`AutoMoviePhysicsLinkInertia.combine` delegating to `src/internal/link-inertia/combineLinkMass.ts`).

Every output traces directly to `props.parts` via mass-weighted centre of mass, tensor frame rotation, and the parallel-axis theorem, delegating the shared tensor-rotation formula to its single engine owner in `@automovie/geometry` (`AutoMovieGeometryPhysicalInertiaTensor.prepareCompute`). No subject-specific branches or kinematics scheduling appear. Full unit file `src/services/AutoMoviePhysicsLinkInertia.test.ts` passed (`8/8`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `combineLinkMass.ts` (`8/8` passed in `src/services/AutoMoviePhysicsLinkInertia.test.ts`): accumulates `sx`, `sy`, `sz` as scalars with zero per-part vector allocations and early-returns zero mass, origin centre, and zero inertia immediately when `parts.length === 0 || mass === 0` without calling `AutoMovieGeometryPhysicalInertiaTensor.prepareCompute` (verified single pass with zero inertia-rotation reads on zero-mass parts at `N = 8, 16`).
- Physical response: Reviewed and inapplicable. Static rigid-body inertia aggregation with zero simulation starts.
- Coupling: Reviewed and inapplicable. Combines rigid sub-parts of one link with no dynamic reaction coupling.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Static rest-frame inertia tensor with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Exact closed-form summation with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact parallel-axis theorem and orthogonal rotation `R I R^T`; no approximation or fit is used.
- Total cost: Reviewed and applied in `combineLinkMass.ts` (`8/8` passed): scalar centre accumulation eliminates `2 * P` temporary vector allocations and `mass === 0` skips `prepareCompute` completely (verified single-read zero-mass work bound at `N = 8, 16`). Duplicating `R diag(I) R^T + m(|d|^2 E - d d^T)` inside Physics to bypass `AutoMovieGeometryPhysicalInertiaTensor.prepareCompute` was reviewed and rejected because Geometry explicitly owns the engine's sole implementation of that tensor sum (`packages/geometry/src/physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct one-shot calculation is justified because `combine` aggregates rigid sub-parts into one `IAutoMovieRigMass` without persistent query state, skipping Geometry tensor assembly completely on `mass === 0` and delegating nonzero-mass sums to Geometry's single owner `AutoMovieGeometryPhysicalInertiaTensor.prepareCompute` rather than duplicating the formula in Physics. No global caches exist, and `src/services/AutoMoviePhysicsLinkInertia.test.ts` (`8/8`) verifies `restores combined mass and inertia after editing and undoing parts and skips empty work` against fresh `structuredClone(parts)`.

- satisfied: false
