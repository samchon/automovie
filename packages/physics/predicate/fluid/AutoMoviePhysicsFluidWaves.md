# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare retained mode storage for still, flat and horizontally displaced water through both surface and particle readers. Include setup, the first read and release.

`@automovie/physics` owns deep-water gravity-wave admission and preparation for `IAutoMovieFluidWavesGerstner` and `IAutoMovieFluidWavesSea` inputs under caller-supplied `gravity`. `prepare` delegates to `src/internal/fluid-waves/prepareFluidWaves.ts#prepareFluidWaves` and falls back to `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum(sea.level, 0, 0, 0, [])` with `describeKernelRefusal` on refusal. Every computed table column (`ampArr`..`travelZArr`), contraction margin `minimumMargin`, and crest/reach bound traces to caller `(sea, gravity)` and the `IPrepared` contract; wind spectra call `AutoMovieGeometrySpectralField.drawSpatial` from `@automovie/geometry` with caller `seed`, `wind`, `shortest`, `count`, and `choppiness`. The same operation serves unrelated Gerstner trains and Phillips wind seas across arbitrary positive gravities, wave counts, zero and nonzero steepnesses, and dimensional rescalings without subject-specific branches; the Phillips tail `0.00405`, `STEEPEST = 0.5`, and long-wave cutoff `Math.sqrt(746)` come from the general Phillips law. No static spatial query, motion scheduling, or body simulation enters this function. Verified across `prepareFluidWaves.test.ts` (`11/11`), `prepareWaveSum.test.ts` (`19/19`), and all `prepare` assertions in `AutoMoviePhysicsFluidWaves.test.ts` (verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; refused calls stop at the first invalid axis and allocate 0 typed buffers, wind seas draw spatial modes via `drawSpatial` without discarded dispersion roots and allocate `modes` lazily on the first nonzero-amplitude mode (`prepareFluidWaves.ts`), flat seas share `anglesAt = evalAnglesAt` with 0 Jacobian buffers (`16 * M + 12` setup doubles), mixed seas pack the Jacobian compactly into one `Float64Array(4 * D)`, and exposed `crest = Math.max(crest, crestHi)` and `reach = Math.max(suppliedReach ?? 0, reachHi)` enclose tail modes (`prepareWaveSum.ts`, `#8829`).
- Physical response: Reviewed and applied; deep-water dispersion `sqrt(gravity) * sqrt(k)` evaluates `sqrt(gravity)` once per call in closed form with 0 simulation starts.
- Coupling: Reviewed and inapplicable; linear deep-water wave superposition couples no rigid or soft bodies (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; wave preparation performs 0 candidate-pair, broadphase, narrowphase, or winding tests.
- Continuous clearance: Reviewed and inapplicable; wave preparation produces no interval clearance certificate.
- Contact and convergence: Reviewed and applied to admission bounds; outward binary64 intervals filter steepness sums in O(1) per wave, replaying exact dyadic `createExactSteepness` only when the outward upper bound reaches 1 while the lower bound stays below 1, and packed contraction falls back to exact quartic `binary64SumProductsSign` only when `packedUpper >= 1`, recording `minimumMargin = 0` so Eulerian reads fail closed (0 solver rounds).
- Approximation: Reviewed and applied; Phillips spectrum synthesis evaluates the closed-form density over `[lowest, highest]` and preserves rounded `length = 2 * pi / k` and degree phase for bit identity with authored Gerstner inputs, while outward-rounded bounds (`upperSum`, `upperProduct`, `upperHypot2`, `lowerSum`, `lowerDiv`) derive `dispAllowance = 0.005 * seaScale`, `PLACE_RATIO = 1e-3`, `PHASE = pi / 360` (0.5 deg), `SURFACE_RATIO = 5e-5`, and `gradInvScale = 2^-gradExp` from `crest` or `1 / kMaxHi`.
- Total cost: Reviewed and applied; whole-request setup is `O(M)` with lazy `modes` allocation in `prepareFluidWaves.ts`, flat seas using `16 * M + 12` doubles (`anglesAt` aliased to `evalAnglesAt`, 0 Jacobian buffers), mixed/displaced seas packing a single `4 * D` Jacobian buffer, and 0 buffers on refusal fallback (`M = 8, 16` allocation gates passed in `prepareFluidWaves.test.ts` `11/11`, `prepareWaveSum.test.ts` `19/19`, and `AutoMoviePhysicsFluidWaves.test.ts` `prepare` cases verified), beating per-wave object allocation plus separate dispersion passes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` returns one request-scoped `IPrepared` handle together with admission `errors` or choppiness `warnings`, with no duplicate admission across helpers or fallbacks. Invariant wave coefficients (`ampArr`..`travelZArr`, pre-scaled `slopeXArr`/`slopeZArr`, compact `jacobian` for displaced seas, `gradInvScale`, and outward error sums) are computed once during preparation so all reads perform zero preparation and zero wave-object property reads (`prepareFluidWaves.test.ts` `11/11`, `prepareWaveSum.test.ts` `19/19`, and all `prepare` assertions in `AutoMoviePhysicsFluidWaves.test.ts` verified); `prepareFluidWaves.ts` preserves rounded `length = 2 * pi / k` and degree `phase` solely to guarantee bit identity with authored Gerstner trains. Collision hierarchies and pair lists do not apply, and no global cache is used.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepareWater

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check whether requesting displacement after a height-only edit, then undoing it, restores the original sample values and buffer counts.

`@automovie/physics` owns preparing the dynamic surface of a declared `IAutoMovieEnvironmentWater` body under caller-supplied `gravity`. When `water.waves` is absent, `prepareWater` returns `prepareWaveSum(water.height, 0, 0, 0, [])`; when present, it combines `level: water.height + water.waves.level` and delegates to `prepareFluidWaves(sea, gravity)`, falling back to a still surface at `water.height` with `describeKernelRefusal` on refusal. Every computation traces to `water.height`, `water.waves`, and `gravity`, serving arbitrary water bodies without subject-specific branches and leaving static outlines to `@automovie/geometry` and timing to `@automovie/kinematics`. Two earlier engine checks failed `counts water preparation by displacement demand` because the input at `2^25` has zero binary32 storage error. The revised test accepts that exact coordinate and also requires atomic refusal at `2^25 + 1` on the same prepared frame. All 109 cases in the six wave and opening proof files passed in complementary Vitest selections of 90 and 19 cases.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; absent `water.waves` and refusal fallbacks short-circuit to the empty-wave still reader with 0 typed buffers (`8/16` allocation gates passed), flat wavy water uses `16 * M + 12` setup doubles with 0 Jacobian buffers, mixed seas pack a single `4 * D` Jacobian buffer, and outward-rounded `crest = Math.max(crest, crestHi)` and `reach = Math.max(suppliedReach ?? 0, reachHi)` enclose tail modes (`prepareWaveSum.ts`, `#8829`).
- Physical response: Reviewed and applied; still water requires no solver and wavy water uses closed-form deep-water dispersion with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs, broadphase visits, or winding tests.
- Continuous clearance: Reviewed and inapplicable; no interval clearance proof.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied. `prepareWaveSum.ts` checks still height before any read. The public `prepareWater` test preserves an exactly representable `2^25` in both destination widths. Rounding the adjacent `2^25 + 1` to binary32 loses a metre, beyond `0.005 * stillScale`, so neither vector may be written.
- Total cost: Reviewed and applied. Still water needs no typed buffers. At eight and sixteen waves, `counts water preparation by displacement demand` requires at most 22 flat buffers and strictly fewer buffers and bytes than a displaced train. Only displacement needs the horizontal Jacobian.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareWater` returns one request-scoped `IPrepared` handle with its findings and prepares invariant wave coefficients once before reads (0 preparation for still water, zero preparation after setup for wavy water), with rejected-edit and undo restoration tested directly through `prepareWater` in `AutoMoviePhysicsFluidWaves.test.ts`. Collision hierarchies and pair lists do not apply, and no global cache is used. The same still frame succeeds for exact coordinates before the inexact binary32 write fails without touching the sentinels.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Include a steep surface that requires backtracking and an exactly flat control. Compare the residual and fallback with the original law at the same coordinates.

`@automovie/physics` owns Eulerian surface evaluation `(x, z, t) -> ISample` (`height`, unit upward `normal`, `velocity`) on a prepared gravity-wave surface (`src/internal/fluid-waves/prepareWaveSum.ts`). Every operation traces to caller `(x, z, t)` and prepared wave tables: zero-steepness waves take closed-form `evaluateFlatSample`, while displaced waves invert the horizontal map `X(u, v, t) = (x, z)` before evaluating height and velocity at the recovered rest coordinates. The same implementation serves still, flat, single-wave, crossing, mixed, and Phillips wind seas across valid coordinates, times, and unit rescalings without subject-specific branches. Verified across `prepareWaveSum.test.ts` (`19/19`) and all `at` cases in `AutoMoviePhysicsFluidWaves.test.ts` (verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; still water runs 0 loops, flat seas run 0 Newton trials (`M` trig pairs) using `screenPair` (`screenTrigCosineError`) with directed `encloseTrigError` fallback only on miss, mixed seas iterate Newton only over `displacedArr` (`D` waves) with compact `jacobian` (`4 * D`) and hoisted `normX`/`allTime`/`displacedTime`, screening `cosine` in `certifyCandidate` (retaining exact directed `sine` where the Newton inverse step needs it) and screening both terms in `checkDisplacedNormal`, reusing accepted `sineAt`/`cosineAt` entries for height, normal, and velocity.
- Physical response: Reviewed and applied; flat seas evaluate in closed form (0 solves), displaced seas solve only the 2D horizontal rest-coordinate inverse, and 0 dynamic simulation starts occur.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 candidate pairs, broadphase visits, or winding tests.
- Continuous clearance: Reviewed and inapplicable; single-instant point query.
- Contact and convergence: Reviewed and applied to root convergence; zero-offset Newton-Raphson with analytic 2x2 Jacobian and Armijo backtracking (`MAX_NEWTON = 64`, `MAX_BACKTRACK = 32`, no cross-call warm start) stops only when outward-certified residual `upperSum(resHi, irreducibleErr) <= target` guarantees `PLACE_RATIO * seaScale`, `PHASE = pi / 360`, and `SURFACE_RATIO * seaScale`, resumes refinement if coordinate error blocks the `0.5 deg` normal cone while residual remains nonzero, and throws `RangeError` when `least <= 0` or unresolved.
- Approximation: Reviewed and applied; O(1) scaled normal-cone (`certifyWaveNormal`, `SIN_HALF_DEG_LO`) and height bounds conservatively screen ordinary reads and fall back to exact dyadic derivative/height replay (`exactDyadicSum` + `twoSumError` + outward `midpointError`) whenever the fast bound cannot decide (including 30.96 deg cancelled-derivative and `x = 2^64` hazards).
- Total cost: Reviewed and applied; `O(M)` for flat seas and `O(H * D + M)` for displaced seas (`H <= 7` on steep backtrack control, `H = 1` at exact zero-phase crest) with 0 typed-buffer allocations on both fast and dyadic fallback paths and `screenPair` cutting directed `encloseTrigError` calls strictly below unscreened directed controls (`prepareWaveSum.test.ts` `19/19`, `AutoMoviePhysicsFluidWaves.test.ts` verified), beating full-`M` Newton and per-call scratch allocation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`at` reads exclusively from prepacked wave arrays and outward bounds prepared once by `prepareWaveSum`, performing zero wave-object property reads and zero allocations of wave tables or scratch buffers (`prepareWaveSum.test.ts` `19/19` and all `at` assertions in `AutoMoviePhysicsFluidWaves.test.ts` verified). Synchronous scratch (`timePhasesAt`, `slotA`, `slotB`, `sineAt`, `cosineAt`, `normalScratch`) is overwritten per call without leaking references or warm-starting from prior calls, preserving bit-identical order-invariant answers. Single-instant `at` recomputes `phaseArr[i] - freqArr[i] * t` per call (multi-point callers at fixed `t` bind `frame(t)` or `ground(t)` once). No global cache is used.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Repeat a frame at one second, change only the time, then restore it. Count time-coefficient preparations separately from spatial evaluations.

`@automovie/physics` owns binding one film second `t` on a prepared wave surface (`IPrepared.frame(t) -> (x, z) => ISample`) for repeated Eulerian queries with identical inverse, accuracy certification, and failure semantics to `at`. `phases = phasesAt(t)` traces directly to `t` and prepared `(phaseArr, freqArr)` and throws `RangeError` on phase overflow (`checkedWavePhase`), serving still, flat, displaced, and wind seas without subject-specific branches. Verified across `prepareWaveSum.test.ts` (`19/19`) and all `frame` cases in `AutoMoviePhysicsFluidWaves.test.ts` (verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; still water allocates 0 buffers and runs 0 phase loops, while wavy seas compute `M` time phases and hoist `allTime` and `displacedTime` frame bounds once per bound frame instead of recomputing them across `Q` reads, inheriting `at`'s `screenPair` trig screening with directed fallback only on miss.
- Physical response: Reviewed and applied; closed form for flat seas, 2D horizontal inverse only for displaced seas, 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; fixed-time point sampler.
- Contact and convergence: Reviewed and applied; inherits `at`'s bounded zero-offset Newton solver (`MAX_NEWTON = 64`, `MAX_BACKTRACK = 32`) and `RangeError` refusal on unresolved cases.
- Approximation: Reviewed and applied; inherits `at`'s O(1) scaled normal-cone (`0.5 deg`) and height screens with exact dyadic fallback.
- Total cost: Reviewed and applied; for `Q` reads at one second `t`, total cost is `O(M)` bind with 1 `Float64Array(M)` (`8 * M` bytes, released when the closure drops, guarded directly via `observeTypedBuffers(() => btSurface.frame(0))` in `prepareWaveSum.test.ts:1114`) plus `Q` zero-allocation reads with `screenPair` trig screening, saving `(Q - 1) * M` phase subtractions, overflow checks, and `allTime`/`displacedTime` frame-bound evaluations over `Q` calls to `at` (`prepareWaveSum.test.ts` `19/19`, `AutoMoviePhysicsFluidWaves.test.ts` verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`frame(t)` prepares `phasesAt(t)`, `allTime = timeBound(t)`, and `displacedTime = displacedBound(t)` once from prepacked `(phaseArr, freqArr)` and every returned `(x, z)` query reuses that immutable `Float64Array`, hoisted frame bounds, and prepacked wave tables with zero wave-object reads or rebuilds. Distinct bound frames (`f0`, `f1`) interleave cleanly with bit-identical parity against standalone `at` (`prepareWaveSum.test.ts` `19/19` and all `frame` assertions in `AutoMoviePhysicsFluidWaves.test.ts` verified). No global cache is used.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.particle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare a prescribed particle with the matching material point on displaced water. Count inverse trials and typed buffers at the consumer.

`@automovie/physics` owns forward Lagrangian particle displacement `(x, z, t) -> IAutoMovieVector3` on a prepared wave surface (`src/internal/fluid-waves/prepareWaveSum.ts`). Every operation traces to rest coordinates `(x, z)`, film second `t`, and prepared wave arrays to compute `(x - sum(shiftX * sin), level + sum(amp * cos), z - sum(shiftZ * sin))` certified within `0.005 * seaScale`. It serves unrelated still, flat, displaced, crossing, and wind seas across valid coordinates and unit rescalings without subject-specific branches. Verified across `prepareFluidWaves.test.ts` (`11/11`), `prepareWaveSum.test.ts` (`19/19`), and all `particle` cases in `AutoMoviePhysicsFluidWaves.test.ts` (verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; still water runs 0 wave loops, flat seas skip horizontal shift reads (`reads === 0` in proxy test except signed `-0`), skip `writeSineCosine` (using `cos` only unless `-0`), pass `phases` directly, and both flat and displaced `particle` use `screenPair` (`screenTrigCosineError`) with directed `encloseTrigError` refinement only on miss before changing summation order (`prepareWaveSum.ts`), while normal, velocity, and Newton inversion perform 0 work.
- Physical response: Reviewed and applied; resolved entirely in closed form with 0 inverse solves and 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 candidate pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant point query.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; outward-rounded Higham summation bounds (`certifyForwardDisplacement`, requiring finite `sinTrigErr` and `cosTrigErr` on the fast path) screen ordinary reads against `0.005 * seaScale` (never world origin distance) and fall back to exact `exactDyadicSum` plus Knuth `twoSumError` and outward `midpointError` on cancellation or large world offsets (`x = 2^54`), throwing `RangeError` when uncertifiable.
- Total cost: Reviewed and applied; `O(M)` operations (`M` `cos` calls on flat seas, `M` trig pairs on displaced seas, `0` inverse trials, `0` typed-buffer allocations on fast and fallback paths, no buffers to release), beating both prior unscreened displaced controls (`549` vs matched screened control at `M = 8, 16` with height and position parity in `prepareWaveSum.test.ts` `19/19`) and Eulerian `at` (`O(H * D + M)`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`particle` reads exclusively from prepacked wave arrays prepared once by `prepareWaveSum`, performing zero wave-object property reads and zero typed-buffer allocations (`prepareWaveSum.test.ts` `19/19` and all `particle` cases in `AutoMoviePhysicsFluidWaves.test.ts` verified), returning a fresh `{ x, y, z }` object without leaking closure scratch. No global cache is used; callers sampling fixed rest coordinates across many times reuse spatial trig via `lagrangian(plan)(t)`.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.lagrangian

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Change a point and a time independently, then undo both. Compare the table with direct particle reads including the error-screen fallback.

`@automovie/physics` owns preparing a batch of Lagrangian rest places `plan` (`[x0, z0, ...]`) on a prepared wave surface (`IPrepared.lagrangian(plan) -> (t) => ILagrangianFrame`) so spatial wave phases `k . rest + phase` are turned into sine/cosine pairs once and combined with per-frame `omega * t` sines/cosines across many film seconds. All tables (`rest`, `restSine`, `restCosine` per plan; `timeSine`, `timeCosine` per frame `t`) trace directly to caller `plan`, `t`, and prepared wave arrays, snapshotting `plan` so caller mutations cannot corrupt bound frames. It serves still, flat, displaced, and wind seas without subject-specific branches. Verified across `prepareWaveSum.test.ts` (`19/19`) and all `lagrangian` cases in `AutoMoviePhysicsFluidWaves.test.ts` (verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; still water allocates only the validated `rest` snapshot (`copyRestPlaces`, rejecting odd/invalid plans), and wavy seas compute `P * M` spatial trig pairs once across all `F` frames plus `F * M` temporal trig pairs total instead of `F * P * M`, screening both rest and frame trig errors through `lagTableError(..., false)` (`screenPair`) and running directed `encloseTrigError` (`refine`) lazily at most once per retained plan and frame only on miss (`prepareWaveSum.ts` lines 529-554, 1630-1665).
- Physical response: Reviewed and applied; closed-form Lagrangian angle-difference precomputation with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; discrete frame binding.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact angle-difference identities `sin(a - b)` and `cos(a - b)` with outward-rounded `combineTrigError` (including `+ 4 * Number.MIN_VALUE`) propagating `maxRestTrigErr` and `maxTimeTrigErr` including unknown (`Infinity`) trig error bounds unclamped to `sampleInto` (`#8829` unknown-bound fix in `prepareWaveSum.ts`, `0.005 * seaScale` position and `0.5 deg` normal limits) and `checkedWavePhase` overflow checks.
- Total cost: Reviewed and applied; `M * (P + F)` trig calls vs `F * P * M` for repeated `particle`, screened `lagTableError` avoiding eager directed `encloseTrigError` on ordinary plans/frames, `<= 3` plan buffers (`<= 16 * P * (M + 1)` bytes), `<= 2` per-frame buffers (`<= 16 * M` bytes, released with frame), and bounded peak live bytes guarded at `M = 8, 16` in `prepareWaveSum.test.ts` (verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`lagrangian(plan)` snapshots `plan` and precomputes all invariant `restSine`/`restCosine` values once from prepacked wave tables with zero wave-object reads across all frames and places (`prepareWaveSum.test.ts` `19/19` and all `lagrangian` assertions in `AutoMoviePhysicsFluidWaves.test.ts` verified). Each bound `t` reuses `rest`, `restSine`, and `restCosine` without rebuilding them and hoists `timeSine`, `timeCosine`, `absT`, `timeOmegaTerm`, and `combUniform` once for every `sampleInto` call at `t`. Mutating caller `plan` after binding leaves the bound plan intact while a new `lagrangian(plan)` reflects edits. No global cache is used.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.ground

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare held ground heights and derivatives with a freshly prepared ground at two times. Include the no-wave case and retained allocation cost.

`@automovie/physics` owns binding one film second `t` of a prepared gravity-wave surface as an `IAutoMovieMotionGround` (`height`, `normal`, `sample`) for hull-fit and ground-support consumers (`src/internal/fluid-waves/prepareWaveSum.ts`). Every operation traces to `t`, `(x, z)`, and prepared wave tables: `height` omits velocity and normal work, `normal` omits height and velocity work, and `sample` fuses both from one inversion without velocity. It serves still, flat, displaced, mixed, and wind seas without subject-specific branches, leaving static ground queries to `@automovie/geometry` and timing to `@automovie/kinematics`. Still-water `ground().normal()` now calls `checkStillHeight()` (`prepareWaveSum.ts:137`) consistently with `ground().height` and `ground().sample`, verified across `prepareWaveSum.test.ts` (`19/19`) and all `ground` assertions in `AutoMoviePhysicsFluidWaves.test.ts` (verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; hoists `phases = phasesAt(t)`, `absT`, `timeOmegaTerm = timeBound(t)`, and `displacedTime = displacedBound(t)` once per frame, executes 0 velocity ops, 0 normal ops on `height` (plus `cos`-only flat waves and `screenTrigCosineError`), 0 height ops on `normal`, 1 fused inversion instead of 2 on `sample`, `screenPair` trig screening on `normal` and `sample` via `evaluateSample`, and 0 wave loops/allocations on still water (with `checkStillHeight()` enforced consistently across `height`, `normal`, and `sample`).
- Physical response: Reviewed and applied; closed form for flat seas, 2D horizontal inverse only for displaced seas, 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant surface query.
- Contact and convergence: Reviewed and applied to inverse convergence; bounded zero-offset Newton solver (`MAX_NEWTON = 64`, `MAX_BACKTRACK = 32`, `needCosine = false, certifyNormal = false` for `height`) with certified residual stopping bound and `RangeError` on unresolved inversion or non-upward normal.
- Approximation: Reviewed and applied; `screenPair` / `screenTrigCosineError` and O(1) `canAcceptFastHeight` / `certifyWaveNormal` (`0.5 deg`, `SURFACE_RATIO * seaScale`) conservatively screen ordinary reads and fall back to directed `encloseTrigError` plus `exactDyadicSum` + `twoSumError` + outward `midpointError` on miss or cancellation (`x = 2^64`, `level = 2^54`, `x = 1e16`).
- Total cost: Reviewed and applied; `<= 1` `Float64Array(M)` (`<= 8 * M` bytes, 0 for still water, released with ground handle) plus 0 typed-buffer allocations per query, with `fusedPairs < splitPairs`, mixed `ground.height` skipping flat `writeSineCosine` pairs, and screened `adjacentFloat64` calls strictly below unscreened directed controls at `M = 8, 16` (`prepareWaveSum.test.ts` `19/19`, `AutoMoviePhysicsFluidWaves.test.ts` verified).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`ground(t)` prepares `phases`, `absT`, and `timeOmegaTerm` once for instant `t` from prepacked wave tables and reuses them across all `height`, `normal`, and `sample` reads with zero wave-object reads and zero typed-buffer allocations (`prepareWaveSum.test.ts` `19/19` and all `ground` assertions in `AutoMoviePhysicsFluidWaves.test.ts` verified). `sample` reuses the single horizontal inversion and `sineAt`/`cosineAt` scratch for both height and normal while returning fresh objects so caller mutations cannot corrupt internal scratch. No global cache is used.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.ILagrangianFrame.sampleInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Use a reused destination across distinct indices. Compare all components against direct sampling when the table bound succeeds and when it falls back.

`@automovie/physics` owns writing displaced particle position `(px, py, pz)` and optional certified upward surface normal into caller-supplied `Float64Array | Float32Array` buffers for rest place `place` on a bound Lagrangian frame (`src/internal/fluid-waves/prepareWaveSum.ts`). Every operation traces to `place`, buffers/offsets, `timeSine`/`timeCosine`, `rest`/`restSine`/`restCosine`, and prepared wave arrays; when `normal === null`, all slope, Jacobian, and normal-certification work is skipped. It serves still, flat, displaced, crossing, and wind seas in both precisions without subject-specific branches, throwing `RangeError` atomically without mutating caller buffers on unrepresentable outputs. The public `prepareWater` displacement test and `still water refuses a one-metre storage error before writing either vector` verify both output widths and both preserved destination vectors. All 109 cases in the six wave and opening proof files passed in complementary Vitest selections of 90 and 19 cases.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied; computes `sin(r - wt)` and `cos(r - wt)` via 4 multiply-adds per wave (0 trig calls), validates `place`, `positionOffset`/`normalOffset` capacity, and shared-buffer byte overlap via `checkDestination` before writing (`prepareWaveSum.ts`, `AutoMoviePhysicsFluidWaves.test.ts`), skips slope/Jacobian/normal work when `normal === null`, skips horizontal shift reads on flat seas (unless `-0`), walks compact `jacobian` (`4 * D`) via `displacedArr` on displaced seas and skips Jacobian loops on flat seas when `normal !== null`, and defers `sineAt`/`cosineAt`/`evalAnglesAt` scratch writes strictly to exact dyadic fallback (`0` scratch writes on ordinary fast path in `prepareWaveSum.test.ts` passing CI).
- Physical response: Reviewed and applied; closed-form forward Lagrangian evaluation with 0 inverse solves and 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant point write.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied. For `#8829` unknown bounds, when `lagState !== null` (`prepareWaveSum.ts`), `resolveCertifiedNormal` and `certifyForwardDisplacement` keep unknown (`Infinity`) Lagrangian trig error bounds unclamped, scale `horizontalBound`/`verticalBound` by `upperSum(1, trigErr)`, and require finite `sinTrigErr`/`cosTrigErr` on the fast path, falling back to exact dyadic replay (`exactDyadicSum` + `twoSumError` + outward `midpointError` + `computeLagWaveErr`) and refusing atomically without touching caller sentinels. The still reader measures actual storage error with `upperHypot3` before committing either vector. The exact power of two succeeds and a one-metre binary32 error raises `RangeError`.
- Total cost: Reviewed and applied; `O(M)` multiply-adds, 0 trig calls, 0 typed-buffer allocations on fast and fallback paths, 0 scratch writes on fast path, `<= 3 * M` lazy fallback writes on 31 deg cancellation control, `checkDestination` guards destination capacity and overlap before writing, and `lagFallback` array references cleared in `finally` (`M = 8, 16` guarded in `prepareWaveSum.test.ts` `19/19`), beating per-sample `particle` + Eulerian inversion.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sampleInto` reuses prepacked wave tables from `prepareWaveSum`, `restSine`/`restCosine` from `lagrangian(plan)`, and `timeSine`/`timeCosine`/`timeOmegaTerm`/`combUniform` from the bound frame with zero preparation, zero wave-object reads, and zero typed-buffer allocations. If both position and normal enter exact dyadic fallback in one call, `lagFallback.materialized` computes `sineAt`/`cosineAt`/`computeLagWaveErr` once and reuses them across both checks, then `finally` releases frame array references (`prepareWaveSum.test.ts` `19/19`). No global cache is used.

- satisfied: false
