# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.initial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Check the first state consumed by replay at rest and with a nonuniform initial field. Count output and replay allocations separately.

`@automovie/physics` owns shallow-water state initialization on an admitted `IAutoMovieFluidDomain` (`src/physics/AutoMoviePhysicsFluid.ts#initial`, delegating to `src/internal/fluid-solver/simulateFluidDomain.ts#simulateFluidDomain(domain, 0)`). The requested result is the resting `IAutoMovieFluidState` at step 0 with authored cell depths, zero staggered C-grid face velocities, initial volume `sum(depth[c] * cellX * cellZ)`, and zero volume ledgers, tracing every field directly to `domain.id`, `domain.grid`, `domain.depth`, and `domain.solver.fixedStepDuration`. It serves arbitrary admitted basins and length rescalings without subject-specific branches, leaving static basin geometry to `@automovie/geometry` and timing to `@automovie/kinematics`. Verified across full `src/physics/AutoMoviePhysicsFluid.test.ts` (`17/17`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `simulateFluidDomain.ts`: skips `IFluidReplay` typed-array allocation when `asked === 0` (`buffers === 0` guarded in `AutoMoviePhysicsFluid.test.ts`) and constructs step-0 state directly with 0 simulation steps.
- Physical response: Reviewed and applied; resting step-0 readout uses closed-form volume summation with 0 simulation starts.
- Coupling: Reviewed and inapplicable; single-domain initial snapshot has 0 coupled rigid/soft groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs, broadphase visits, or winding tests.
- Continuous clearance: Reviewed and inapplicable; single-instant state snapshot.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact copy of authored depths, exact zero velocities, and declared-order binary64 volume sum without overflow checks on unvalidated extreme depths.
- Total cost: Reviewed and applied in `simulateFluidDomain.ts` (`O(cells + faceX + faceZ)` arithmetic with 3 output arrays and 0 transient `IFluidReplay` typed-array allocations on step 0, guarded directly in `AutoMoviePhysicsFluid.test.ts` `17/17`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`initial` constructs step-0 `IAutoMovieFluidState` directly without allocating transient `IFluidReplay` buffers or retaining replay history (multi-step callers use `replay` or `prepare`), with no global cache. Full `src/physics/AutoMoviePhysicsFluid.test.ts` (`17/17`) verifies step-0 buffer isolation (`initial.depth !== domain.depth`), zero replay allocations, and edit/undo parity against fresh `simulate(fresh, 0)`.

- satisfied: false

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepareDrops

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare a seek, reverse seek and restored time against a fresh replay. Include the birth-depth retention limit and confirm that no surface mesh is prepared.

`@automovie/physics` owns binding ballistic spray drop emitters to an admitted shallow-water domain clock (`src/physics/AutoMoviePhysicsFluid.ts#prepareDrops`, delegating to `src/internal/fluid-features/prepareDropsAt.ts`). The returned `(elapsed: number) => IAutoMovieStagingResult<IAutoMovieFluidDrops, IAutoMovieFluidDrops>` sampler evaluates living ballistic drops over solved emitter depths without building a display mesh, clamping out-of-range seconds (`elapsed < 0` or `state.step < asked`) to the nearest solved step alongside a `range` finding. Every calculation traces to `domain` and `elapsed`, serving arbitrary basins, emitter sets, and length/time/gravity rescalings without subject-specific branches. Verified across full `src/physics/AutoMoviePhysicsFluid.test.ts` (`17/17`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareDropsAt.ts`: skips display-mesh preparation (0 mesh vertices), deduplicates unique emitter cells (`uniqueEmitterCells`, `emitterCellSlot`), stores only emitter-cell depths per birth step inside bounded `birthDepths` reusing evicted `Float64Array` slots (`buffers === capacity` at `N = 128, 256`), and routes empty-emitter domains (`domain.emitters.length === 0`) to `prepareEmptyDrops` retaining only a single advancing `IFluidReplay` state with zero snapshot history or rewind strictly to detect numerical stops/reachable clock, dropping the state once `reached === end` (`buffers === 0` at step 0, `buffers === held` on repeat reads, numerical overflow stop reported).
- Physical response: Reviewed and applied; drops follow closed-form ballistic flight from emitter birth depths, starting shallow-water stepping only to supply emitter depths and solved step limits.
- Coupling: Reviewed and applied; spray drops are one-way coupled to emitter cell depths without feeding momentum back into the shallow-water domain (1 fluid domain, independent particles).
- Collision pruning: Reviewed and inapplicable; 0 obstacle collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; discrete-time drop sampling.
- Contact and convergence: Reviewed and inapplicable; explicit fixed-step C-grid updates and closed-form projectile formulas perform 0 iterative contact rounds.
- Approximation: Reviewed and applied; exact fixed-step replay and closed-form ballistic trajectories with explicit `range` findings on out-of-range or overflow-truncated seconds (no uncertified fit).
- Total cost: Reviewed and applied in `prepareDropsAt.ts`: omits surface mesh buffers compared to `AutoMoviePhysicsFluid.prepare`, bounds `birthDepths` memory within `STEP_HISTORY_BYTES / 16` while reusing evicted buffers (`N = 128, 256` guarded in `AutoMoviePhysicsFluid.test.ts`), uses a single advancing state with zero history snapshots for empty-emitter domains, and releases replay state when the closure drops (`17/17`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareDrops` binds one `prepareFluidDomainReplay(domain)` (or single-state `prepareEmptyDrops` when `emitters.length === 0`), deduplicates emitter cells once (`uniqueEmitterCells`, `emitterCellSlot`), and binds `prepareFluidDrops(domain, depthAt)` once before reads. Repeated `elapsed` calls reuse the bounded replay history and evicted `birthDepths` buffers (`emitterCount` doubles per birth step instead of whole-grid copies, `buffers === capacity` at `N = 128, 256`), with no global cache. Full `src/physics/AutoMoviePhysicsFluid.test.ts` (`17/17`) verifies `reuses evicted birth depth buffers for %i distinct emitter cells` and `replays drops from their actual birth depths after seeks and domain edits` matching fresh `prepareDrops(fresh)` across seeks, edits, and restore.

- satisfied: false
