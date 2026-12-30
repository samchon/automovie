# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Trace one changed carrier through frame and impulse readers, then undo. Count repeated preparation and compare force, torque and ordered diagnostics with a fresh reader.

Requested result: prepared `IReader` (`jumps`, `pushes`, `even`, `limits`, `release`, `read`) aggregating all physical influences acting on one free body as functions of `(second, state)`, together with validation and assumption findings in `IAutoMovieStagingResult<IReader, IReader>`, owned by Physics (`AutoMoviePhysicsInfluencePreparing.prepare` delegating to `src/internal/influence/prepareInfluence.ts`, `prepareInfluences.ts`, `prepareFrameReader.ts`, `readFlowPoints.ts`, `prepareFluidLaw.ts`, `inFluidOutline.ts`, and `createReader.ts`).

Every prepared law, `#8930` finite water `volume` (`outline`, `holes`, `bedY`), fluid rivalry check, mass assumption, and jump second traces directly to `body`, `laws`, `gravity`, `interval`, and `tolerance`, delegating static planar water-outline containment to `@automovie/geometry` (`AutoMovieGeometryPlanarGeometry.placeInRing` in `inFluidOutline.ts`) and frame/cubic math to `@automovie/geometry`, with no subject-specific branches and no kinematics scheduling. One fluid/field/tie/force pipeline serves all free bodies and is shared with `AutoMoviePhysicsInfluenceMeasuring.measure`. Full unit suites `src/services/AutoMoviePhysicsInfluencePreparing.test.ts` (`32/32`) and `src/internal/influence/prepareFrameLoad.test.ts` (`7/7`) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareInfluences.ts`, `prepareFrameReader.ts`, `readFlowPoints.ts`, `prepareFluidLaw.ts`, and `createReader.ts` (`32/32` in `AutoMoviePhysicsInfluencePreparing.test.ts` and `7/7` in `prepareFrameLoad.test.ts` passed): skips laws outside `interval` or targeting other bodies, skips fluid-only solid geometry when no active fluid exists, caches `fieldsByBody[body]` once per body instead of per fluid, passes `source` to `readRivals`, checks `acts(influence, second)` before placing root/link frames or clearing `readWrench` so inactive seconds perform zero link placements, checks `#8930` `bedY` and `inFluidOutline` before calling `wave(...)` so dry probes perform zero wave evaluation, caches the 13-double `previous` state unconditionally across `read()`, `IPush.read()`, and `limits.over()`, and deduplicates shared `IFrameTold` callbacks via `prepareFrameReader`'s third optional `sample` parameter (`2` to `1` reads per independent call).
- Physical response: Reviewed and applied. Computes generalized wrenches (`force`, `moment`), instantaneous `pushes`, and state bounds (`limits`) as inputs to an external rigid-body integrator (`AutoMoviePhysicsFlight`) with zero internal simulation starts, flagging `even: true` when no force depends on state so downstream flight can use closed-form integration.
- Coupling: Reviewed and applied. Prepares influences for the single requested body while coupling external carrier frames, ties, fields, and rival fluids through prepared frame readers without solving multi-body dynamics.
- Collision pruning: Reviewed and inapplicable. Evaluates buoyancy, drag, fields, ties, and point forces with no broadphase, narrowphase, or winding collision pruning.
- Continuous clearance: Reviewed and inapplicable. Evaluates instantaneous state-dependent forces and threshold `over(second, state)` functions rather than proving continuous surface clearance; smooths level-surface fluid entry over `tolerance` (`NEAR = 0.001` fallback with finding) to prevent step discontinuities.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form law evaluation per `(second, state)` with zero iterative solver rounds; reports unreadable laws, missing drag/settling/mass assumptions, overlapping fluids, and invalid wave parameters via findings.
- Approximation: Reviewed and applied. Models buoyancy via eight solid corners below the fluid surface (plain or wave-perturbed, clipped by `#8930` horizontal `bedY` and excluded outside `outline`/inside `holes` via `inFluidOutline.ts`), drag via projected area and stated/assumed drag coefficient, settling via critical-damping share, and open meshes as zero volume, reporting every assumption (drag, settling, open-mesh zero volume, unheard frame rule, wave wind-limiting warning) through explicit findings (`32/32` passed).
- Total cost: Reviewed and applied in `createReader.ts`, `readFlowPoints.ts`, `prepareFluidLaw.ts`, `prepareInfluences.ts`, and `prepareMade.ts` (`32/32` in `AutoMoviePhysicsInfluencePreparing.test.ts`, `7/7` in `prepareFrameLoad.test.ts`, and `19/19` in `AutoMoviePhysicsInfluenceMeasuring.test.ts` passed): scalar `gather` eliminates per-link `[0, 1, 2].map(...)` allocations, `createReader` shares precomputed `influenceJumps` and scratch `Float64Array`s across `release(statement)` (`f64Allocs === 0` on `release`) and enables `previous` caching unconditionally (`placements === 1` across `read` and `IPush.read` without `limits`), `readFlowPoints` computes corner geometry scalarly without `axes.map`/`middle.map`/`arms.reduce` and reuses `flowScratch` passed from `prepareFluidLaw` (`scratchAllocs === 0` `Float64Array`s on waved steady-state reads), `prepareInfluences` reuses `[0, 0, 0]` `sum` scratch and caches `fieldsByBody[body]`, `prepareMade` preallocates owned member `places` and constant `leaves`, and `prepareFrameReader` shares one lazy `Float64Array(FRAME)` for shared `IFrameTold` references per `sample.epoch`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparing an `IReader` once per request before integrator reads is justified because solid volumes/projected areas, fluid surfaces, wave spectra, rival lists, per-influence jump lists (`influenceJumps`), `flowScratch`, and frame-rule bindings are invariant across hundreds of integrator RHS evaluations (`AutoMoviePhysicsInfluencePreparing.test.ts` `32/32` passed verifying one solid measurement per solid/declaration, unconditional `previous` placement reuse across `read()` and `IPush.read()` even without `limits`, `f64Allocs === 0` scratch and `influenceJumps` reuse on `release(statement)`, request-scoped `sample.epoch` deduplication across `read`, `over`, `push.read`, and `release`, and `reuses the prepared solid through immersion edits and restores the fresh force and findings` with zero extra transform reads). No global cache exists.

- satisfied: false

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameMade.undecided

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Exercise an unresolved frame and a resolved control. Count invocations and compare the producer’s reason and timing with the consuming solver’s report.

Requested result: caller-supplied diagnostic callback `(second, doubt) => void` on `IFrameMade` invoked whenever an `aimed` or `projected` frame rule encounters a degenerate second where no single frame is determined, owned by Physics (`AutoMoviePhysicsInfluencePreparing.IFrameMade.undecided`, inspected by `src/internal/influence/isUnheard.ts` and invoked by `src/internal/influence/prepareMade.ts`).

The callback connects Geometry's `FrameDoubt` diagnosis cleanly to Physics callers without embedding subject-specific rules or swallowing degenerate frame assumptions: omitting `undecided` on a rule that can be undecided triggers an explicit `"missing"` finding during `prepareInfluences`. Full unit suites `src/services/AutoMoviePhysicsInfluencePreparing.test.ts` (`32/32`) and `src/internal/influence/prepareFrameLoad.test.ts` (`7/7`) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invokes `undecided(second, doubt)` strictly when `doubt !== null` during a frame read (`src/internal/influence/prepareMade.ts`), performing zero callback work on well-defined seconds (`AutoMoviePhysicsInfluencePreparing.test.ts` `32/32` and `prepareFrameLoad.test.ts` `7/7` passed).
- Physical response: Reviewed and inapplicable. Diagnostic notification hook for degenerate frame rules with zero simulation starts.
- Coupling: Reviewed and inapplicable. Reports doubt on one ruled frame without altering body coupling.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist in the callback contract.
- Continuous clearance: Reviewed and inapplicable. Evaluates pointwise frame degeneracy at `second` with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct notification with zero solver rounds.
- Approximation: Reviewed and applied. Exists specifically so callers observe every second at which a rule falls back to an assumed frame orientation or projection (`FrameDoubt`), while `prepareInfluences` emits a `"missing"` finding if `undecided` is omitted on rules that can be undecided (`32/32` passed).
- Total cost: Reviewed and applied in `prepareMade.ts` and `placeFrame.ts` (`prepareFrameLoad.test.ts` `7/7` and `AutoMoviePhysicsInfluencePreparing.test.ts` `32/32` passed): callback dispatch is O(1) when `doubt !== null` and zero cost otherwise, and `prepareMade` preallocates owned member `places` buffers via `createFramePlace()` and shares a constant `leaves` array when no nested `"made"` member exists.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Presence of `undecided` is checked once during preparation (`prepareInfluences` calling `isUnheard`) so missing-handler warnings emit once per statement rather than per read, `prepareMade` binds the callback closure and owned member `places` once before reads begin, and `prepareFrameReader` propagates its optional `sample` epoch map recursively into made-frame members so shared `IFrameTold` children are not re-read within one call. No global cache exists, and `src/services/AutoMoviePhysicsInfluencePreparing.test.ts` (`32/32`) verifies edit/restore parity of `undecided` doubts, forces, and warnings against fresh preparation (`firstDoubt` -> `clearAim` -> `restoredDoubt`).

- satisfied: false

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameTold.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check a valid moving frame and an invalid component in a reused output buffer. Compare validation work and ordered findings with a clean reader.

Requested result: caller-supplied state-reading callback `(second, out) => void` on `IFrameTold` writing 18 world-frame numbers (position, 3x3 row-major rotation, linear velocity, angular velocity) into caller-provided `out`, owned by Physics (`AutoMoviePhysicsInfluencePreparing.IFrameTold.read`, invoked and validated by `src/internal/influence/prepareFrameReader.ts`).

This contract lets co-simulated external carriers supply live world frames to Physics force/fluid/tie laws without coupling Physics to the carrier's solver or introducing subject-specific branches, throwing `RangeError` if `out.length < 18`, if any position or velocity slot (`0..2`, `12..17`) overflows binary64, or if the 3x3 rotation block is not right-handed orthonormal. Full unit file `src/services/AutoMoviePhysicsInfluencePreparing.test.ts` (`32/32`) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareFrameReader.ts`, `prepareInfluence.ts`, `measureInfluence.ts`, and `createReader.ts` (`32/32` in `AutoMoviePhysicsInfluencePreparing.test.ts` and `19/19` in `AutoMoviePhysicsInfluenceMeasuring.test.ts` passed): writes 18 numbers in-place into caller-supplied `out` with zero heap allocations on unshared frames, and accepts an optional third `sample` parameter (`{ epoch, told }`) propagated recursively through `"made"` frames to deduplicate shared `IFrameTold` references within each independent `read`/`over`/`push.read`/measurement probe (`2` to `1` callback reads while refreshing cleanly across independent calls even at the same second).
- Physical response: Reviewed and inapplicable. Frame-read boundary callback with zero simulation starts.
- Coupling: Reviewed and inapplicable. Supplies one carrier's instantaneous kinematics without changing coupling topology.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Pointwise frame read at `second` with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct write plus O(1) validation with zero solver rounds.
- Approximation: Reviewed and applied in `prepareFrameReader.ts` (`32/32` passed): `assertValidToldFrame` verifies `out.length >= 18`, checks `AutoMovieGeometryMath.overflowsBinary64` on all position/velocity slots (`out[0..2]`, `out[12..17]`), verifies right-handed orthonormality of the 3x3 rotation block within `1e-4`, and requires positive determinant (`det >= 0`), throwing `RangeError` on invalid frames.
- Total cost: Reviewed and applied in `prepareFrameReader.ts` (`32/32` passed): validation runs 18 typed-array loads, 9 overflow checks, 6 dot products, and 1 3x3 determinant with zero per-call allocations (`O(1)`), and shared `IFrameTold` references reuse one lazily allocated `Float64Array(18)` within each `sample.epoch` (`2` to `1` callback reads per shared call).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

In-place writes into caller-owned `Float64Array(18)` buffers avoid per-read output allocations, and `prepareFrameReader` binds the wrapper once during preparation before reads.

Passing the request-scoped `sample` (`{ epoch, told }`) from `prepareInfluence` and `measureInfluence` through `prepareInfluences` and `prepareMade` into `createReader` (`read`, `over`, `push.read`, and `release`) deduplicates repeated reads of a shared `IFrameTold` within one independent reader call (`2` to `1` reads) while incrementing `sample.epoch` at each independent call so mutated carrier frames refresh cleanly even at the same second. No global cache exists, and `src/services/AutoMoviePhysicsInfluencePreparing.test.ts` (`32/32`) verifies edit/restore parity of `IFrameTold.read` (`sign = 1, -1, 1`) against fresh `build(next)` readers and initial force.

- satisfied: false

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IPush.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Read the same impulse at two states, then restore the first. Check linear and angular components independently and count scratch allocation through the flight and loose-body callers.

Requested result: instantaneous impulse and angular-impulse wrench (`out[0..5]`, N*s and N*m*s about the root origin) for one prepared impulse law at its fixed second `IPush.second` and caller-supplied root `state`, owned by Physics (`AutoMoviePhysicsInfluencePreparing.IPush.read`, constructed in `src/internal/influence/createReader.ts`).

Every term traces directly to the prepared `IImpulse` law (`load`, `readPlace`, `readAxes`, `size`, `impulse`, `moment`) and the body's link frames at `second` and `state`, keeping instantaneous impulses out of smooth force curves with no subject-specific branches, static geometry queries, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsInfluencePreparing.test.ts` (`32/32`) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied (`32/32` passed in `AutoMoviePhysicsInfluencePreparing.test.ts`): evaluates only the single impulse statement at its fixed second `at`, increments `sample.epoch` so shared `IFrameTold` frames read at most once per push, reuses cached `previous` link placements across `read()` and `IPush.read()` at the same `(second, state)` even without `limits` (`placements === 1`), and writes into caller-supplied `out[0..5]`.
- Physical response: Reviewed and applied. Computes exact closed-form instantaneous impulse and lever-arm moment about the root origin with zero simulation starts.
- Coupling: Reviewed and inapplicable. Evaluates one impulse law on one body without multi-body contact coupling.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Instantaneous impulse at one second with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form wrench accumulation with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact frame transform, scalar curve evaluation `readSize(size, at)`, and rigid lever-arm transport `r x J` with no approximation or surrogate fit.
- Total cost: Reviewed and applied in `createReader.ts` (`32/32` passed): `IPush.read(state, out)` reuses preallocated `point`, `axes` (`Float64Array(FRAME)` allocated only when `pushes.length > 0`), `previous` (13-double placement cache), and `readWrench` (`readWrench.fill(0)`), and calls scalar `gather(wrench, out)` with zero per-call typed-array or `[0, 1, 2].map` allocations, meeting the `O(L)` link-count bound.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparing `load`, `readPlace`, `readAxes`, `point`, `axes`, `previous`, and `readWrench` once during `prepareInfluences` and `createReader` avoids repeating frame-tree setup and scratch allocations on each read, sharing `previous` link placements unconditionally across `read()`, `IPush.read()`, and `limits.over()` (`placements === 1` without `limits`) and reusing scratch buffers across `release(statement)` (`f64Allocs === 0`) while `sample.epoch` deduplicates shared `IFrameTold` references within one push call (`AutoMoviePhysicsInfluencePreparing.test.ts` `32/32` passed). No global cache exists, and identical inputs produce identical impulses matching fresh `prepare(...)` across edits and release.

- satisfied: false
