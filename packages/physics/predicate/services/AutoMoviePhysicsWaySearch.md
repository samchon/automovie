# src/services/AutoMoviePhysicsWaySearch.ts#AutoMoviePhysicsWaySearch.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare a stationary obstacle, an intervening collision and a tight hold through the pose, lean and hold callbacks. Check interval coverage, candidate reuse and ordered unresolved findings after a pose edit and its undo.

Requested result: eased departure curves (`departures`) and remaining deepest clearance miss (`left`, or `null` when every stage pair meets its gap) routing a movement around an obstacle over `seconds`, together with input-validation findings in `IAutoMovieStagingResult<IWay, IWay>`, owned by Physics (`AutoMoviePhysicsWaySearch.find` delegating to `src/internal/way-search/findWay.ts`).

Every curve and diagnostic traces directly to `bodies`, `seconds`, `stages`, `freedoms`, `pose`, `lean`, `hold`, and `slack`, querying caller-owned kinematics (`pose`, `lean`, `hold`) and prepared clearance solids (`AutoMoviePhysicsClearancePreparing.IPrepared`) without subject-specific branches, static geometry ownership leaks, or motion scheduling. Full unit suites `src/services/AutoMoviePhysicsWaySearch.test.ts` (`20/20`) and `src/internal/way-search/findRun.test.ts` (`2/2` in the CI engine suite) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `findWay.ts` (`20/20` passed in `src/services/AutoMoviePhysicsWaySearch.test.ts`): `prepareWaySearch` poses directly into contiguous `declaredPlaces`, `missAt` inspects only pairs active at a stage boundary, `readWay` skips `pose` and `missAt` at zero-departure seconds using `declaredByAt`, `writeDepartures` compacts untouched freedoms to one 2-knot zero piece, shares one zero `Float64Array` for `start`/`end`, and returns `{ departures: [], left: null }` immediately when `declared.length === 0` before allocating `declaredByAt`.
- Physical response: Reviewed and applied. Computes a single eased kinematic detour key (or held plateau across missed seconds) using local Jacobian `lean` and caller `hold` projection with zero dynamic time-stepping simulation starts.
- Coupling: Reviewed and applied. Evaluates all active stage pairs and all listed `freedoms` jointly against weighted quadratic departure costs (`cost`) and caller `hold` joint constraints so two colliding movers share avoidance proportionally without multi-body dynamic simulation.
- Collision pruning: Reviewed and applied. Uses caller-prepared `AutoMoviePhysicsClearancePreparing.IPrepared` solids and active stage-pair indexing (`missAt`) so inactive stages perform zero distance tests and unchanged seconds reuse `declaredByAt` without re-evaluating clearance (`20/20` passed).
- Continuous clearance: Reviewed and inapplicable by explicit contract. Evaluates clearance only at the caller-supplied discrete `seconds` (continuous between-sample proofs are performed separately by `AutoMoviePhysicsClearanceProof` and `AutoMoviePhysicsSurfaceGap`).
- Contact and convergence: Reviewed and applied. Strictly bounds total search work to at most four readings of `seconds` and ~10 poses across up to 8 candidate sides (`findSide`), returning the least-missing way and reporting any unresolvable obstacle (pocket, end-of-way contact, tight `hold` bound) explicitly in `left` rather than looping indefinitely.
- Approximation: Reviewed and applied. Uses first-order point Jacobians (`lean`) to propose candidate side departures verified by exact caller `pose` and `hold` callbacks, keeping a candidate only when verified `deepestOf(misses)` strictly improves over `best` (falling back to the declared way if no side improves), verified in `src/services/AutoMoviePhysicsWaySearch.test.ts` (`20/20` passed).
- Total cost: Reviewed and applied in `findWay.ts` (`20/20` passed): keeps total `pose` calls linear (`poseCalls <= 3 * count + 24` at `N = 8, 16`), shares one zero endpoint `Float64Array`, skips `declaredByAt` allocation when `declared.length === 0`, computes held-plateau `[first, last]` in a scalar loop without `Math.min`/`Math.max` spreads, and caches `best.deepest` instead of recomputing `deepestOf(best.misses)` per attempt.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Request-scoped preparation in `prepareWaySearch` (validating inputs once, indexing stage pair ranges, and posing the declared way into contiguous `declaredPlaces`) followed by reusing `declaredByAt` across candidate `attempt()` calls avoids redundant `pose` and clearance queries on unchanged seconds.

No global caches exist, and `AutoMoviePhysicsWaySearch.test.ts` (`20/20`) verifies `reuses unchanged seconds and restores every cached miss after editing a departure` (`poses === 0`, `scans === 0` on restored keys at `count = 8, 16`, matching fresh `readWay(build(), structuredClone(keys))`) plus `the same request gives the same bits`.

- satisfied: false
