# src/services/AutoMoviePhysicsFlightTiming.ts#AutoMoviePhysicsFlightTiming.time

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns deriving physical flight duration bounds (`least`, `most`, `prefers` seconds) from caller `body`, `gravity`, `start`, `wishes`, `outside`, `tolerance`, and `begins` before shot timing is fixed (`src/services/AutoMoviePhysicsFlightTiming.ts#time`, delegating to `src/internal/free-flight/timeFlight.ts`, `prepareFlightCase.ts`, and `checkShapeTimes.ts`). Deriving physical flight time belongs in Physics (`clauses.md#ownership-and-demand`), leaving multi-moment scheduling to `@automovie/kinematics`. Every field and finding (`missing`, `conflict`, `missed`, `range`) traces directly to caller inputs: height fixes `sqrt(2h/g) + sqrt(2(h-y)/g)`, speed bounds give the flat-way range, direction fixes a single time, place alone prefers the slowest launch, fixed-second places return the latest stated second, and state-dependent forces invoke `aimFlight`. It serves arbitrary masses, moving targets, air drag, zero gravity, and length/time rescalings without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsFlightTiming.test.ts` passed (`12/12`).

[timeFlight](../../src/internal/free-flight/timeFlight.ts) gives both preparation paths an empty obstacle list. A stated place or height with no outside reader returns from validation before fitting inertia. With outside forces the mass may still be required to convert force to acceleration. An open place takes the full body path. The recorded runs are historical.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `timeFlight.ts`, `prepareFlightCase.ts`, and `checkShapeTimes.ts` (`12/12` passed): scans `wishes` in one pass to detect open (`second === null`) place wishes, invokes full `prepareFlightCase` and `aimFlight` only when an open place wish exists, and otherwise runs timing-only tolerance and `checkShapeTimes` validation without mass/inertia interpolation (`reads === 0` inertia reads across `N = 8, 16` mass keys vs `117/229` previously, while preserving exact ordered findings on malformed tolerances and disordered shape times).
- Physical response: Reviewed and applied; gravity-only timing uses closed-form parabolic formulas (0 simulation starts), invoking `aimFlight` simulation only when state-dependent `outside` forces act on an open `place` wish.
- Coupling: Reviewed and inapplicable; single free body timing (0 coupled multi-body groups).
- Collision pruning: Reviewed and inapplicable; `timeFlight` passes `solids: []` (0 obstacle collision pairs).
- Continuous clearance: Reviewed and inapplicable; obstacle-free duration derivation.
- Contact and convergence: Reviewed and applied; reports impossible speeds (`conflict` with minimum required speed), heights below target (`conflict`), unreachable targets under drag (`missed` with nearest miss distance), and zero-gravity/unbounded open wishes (`missing` with fallback `1 s`) rather than silently succeeding.
- Approximation: Reviewed and applied; exact analytical parabola timing under gravity alone, matching `AutoMoviePhysicsFlight.fly` feasibility on both sides (`0.98 * least` / `1.02 * most`), matching exact `acosh(exp(...))` terminal-drag drop times within caller `tolerance.distance`, and rescaling invariantly with `sL = 3, sT = 1.5`.
- Total cost: Reviewed and applied (`12/12` passed): O(W + K) single-pass closed form with `0` inertia/mass-fitting reads (`reads === 0` at `N = 8, 16` vs `117/229` unoptimized) for stated times and heights, reserving full `prepareFlightCase` and bounded `aimFlight` strictly for open place wishes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`time` reuses the caller's prepared `outside` reader, shares `checkShapeTimes`, `prepareFlightCase`, and `aimFlight` with `AutoMoviePhysicsFlight.fly` without duplicating ballistic or validation logic, and skips full flight-case setup whenever no open `place` wish requires aiming (`reads === 0` at `N = 8, 16`). Direct one-shot computation is justified for timing resolution before scheduling with zero global caches, and `src/services/AutoMoviePhysicsFlightTiming.test.ts` (`12/12`) verifies `checks 8/16 mass keys without fitting inertia for a stated time or height` against fresh inputs across time edits, malformed tolerance/shape edits, and restore.

An open place uses [fillShape](../../src/internal/free-flight/fillShape.ts) once for the request. Positive maximum inertia needs no solid-sphere estimate. Multiple missing scales reuse the same spheres, measuring each centre separately. Compare ordered findings and timings for a change of centre and its undo against fresh timing and flight requests. No independent review or current runs.

- satisfied: false
