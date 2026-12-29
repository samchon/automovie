import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentWater,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieMotionGround,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFluidWaves } from "../internal/fluid-waves/prepareFluidWaves";
import { prepareWaveSum } from "../internal/fluid-waves/prepareWaveSum";
import { describeKernelRefusal } from "../internal/validation-shared/describeKernelRefusal";

/**
 * Deep-water gravity waves. Use `ground(t)` to bind the surface for a hull
 * fit, or `particle` to follow a point from its rest coordinates.
 */
export namespace AutoMoviePhysicsFluidWaves {
  /** The surface at a plan point and second. */
  export interface ISample {
    /** World metres along +Y. */
    height: number;

    /** The unit normal, upward. */
    normal: IAutoMovieVector3;

    /** The fluid's velocity there, metres per second. */
    velocity: IAutoMovieVector3;
  }

  /** The particles of prepared rest places at one film second. */
  export interface ILagrangianFrame {
    /**
     * Evaluate the displaced position of the particle whose rest place has the given index,
     * writing `(px, py, pz)` into `position` at `positionOffset` (default 0) and,
     * when `normal` is supplied, writing the unit upward analytical surface normal
     * into `normal` at `normalOffset` (default 0). Metres beyond 3.4e38 fit a
     * `Float64Array` alone.
     *
     * @throws RangeError If the position or upward normal in the format of its
     *   buffer is unrepresentable. Nothing is written then.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/internal/fluid-waves/prepareWaveSum.ts:1210-1330`). Evaluates forward Gerstner displacement and analytical surface normal strictly from caller-supplied rest plan coordinates, film second, gravity-derived prepared wave parameters and output buffers with no subject knowledge, no reaction coupling and no `node:` or `three` imports. Throws `RangeError` atomically before writing caller buffers on unrepresentable position or normal (`AutoMoviePhysicsFluidWaves.test.ts:169-184`, `prepareWaveSum.test.ts:154-179,708-799`). Implementation revision `ce42cc3bea3` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/internal/fluid-waves/prepareWaveSum.ts:1210-1330` and `prepareWaveSum.test.ts:212-246,708-1176`:
     * - Demand | used | When `normal === null`, skips slope, Jacobian and `resolveCertifiedNormal` work completely (`prepareWaveSum.ts:1239-1273`), verified by position-only vs normal controls in `prepareWaveSum.test.ts:154-179,1129-1139`.
     * - Early exits | unresolved | Still-water (`count === 0`) still enters full loop setup, closure allocation and `certifyForwardDisplacement` instead of a constant copy (`prepareWaveSum.ts:1210-1273`); owner `@automovie/physics`, add zero-wave fast path.
     * - Staging | used | Rest-angle `sin/cos` are computed once in `lagrangian(plan)` and time `sin/cos` once in `frame(t)`; `sampleInto` combines them via angle-difference identities (`prepareWaveSum.ts:1244-1250`).
     * - Independent groups, cancellation, backpressure | inapplicable | Pure synchronous per-vertex evaluation with no coupled bodies or async work.
     * - Shared results and proofs | used | Reuses prepacked rest/time trig arrays and scalar `maxRestTrigErr`/`maxTimeTrigErr` bounds across vertices (`prepareWaveSum.ts:1216-1218`).
     * - Closed forms | used | Evaluates forward Gerstner displacement and tangent cross-product directly in closed form.
     * - Declared motion, solving, simulation | inapplicable | Evaluates a direct forward sum with no declared motion curve, root solve or time-stepped simulation.
     * - Packing, flat expressions, stable order | used | Reads contiguous `Float64Array` wave/rest/time tables in declared index order (`prepareWaveSum.test.ts:248-314`).
     * - Symmetry, repetition, shared topology, selective detail, pruning, active traversal | inapplicable | Evaluates one caller-indexed vertex across all prepared spectral modes.
     * - Copy avoidance | unresolved | Allocates closure `lagWaveErrAt` on every `sampleInto` call even on the fast path (`prepareWaveSum.ts:1219-1237`) and writes `sineAt[i]`/`cosineAt[i]` unconditionally even though only rare dyadic fallback reads them (`prepareWaveSum.ts:1249-1250,1284-1285`); owner `@automovie/physics`, hoist fallback helper and defer scratch writes to fallback.
     * - Algebra, shared factors | unresolved | Multiplies `slopeXArr[i] * gradInvScale` and `slopeZArr[i] * gradInvScale` per wave per vertex (`prepareWaveSum.ts:1291-1292`) instead of prepacking scaled slopes once in `prepareWaveSum`; owner `@automovie/physics`, prepack scaled slopes.
     * - Analytic derivatives | used | Evaluates exact Gerstner surface partials `dP/du` and `dP/dv` directly when `normal !== null` (`prepareWaveSum.ts:1291-1296`).
     * - Recurrences, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance | inapplicable | Closed-form forward evaluation performs no iterative search or linear solve.
     * - Direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax | inapplicable | Evaluates exact Gerstner trig identity directly without spatial/temporal surrogate fitting.
     * - Fitted bounds, discontinuities, exact fallback | used | O(1) Higham displacement check and `certifyWaveNormal` scaled cone check (0.5 deg) fall back to `exactDyadicSum` and `twoSumError` on cancellation (`prepareWaveSum.test.ts:708-835`).
     * - Final error check once | used | Checks final stored `Float64Array`/`Float32Array` position within `0.005 * seaScale` and normal within `0.5 deg` before writing caller buffers (`prepareWaveSum.test.ts:154-179,715-734,820-835`).
     * - Reuse | used | Reuses synchronous `posScratch`/`normalScratch` and prepacked tables with no global cache (`prepareWaveSum.test.ts:1115-1140`).
     * - Instancing, GPU costs | inapplicable | Single-vertex CPU buffer write with no GPU submission or draw-call instancing.
     * - Count | unresolved | `prepareWaveSum.test.ts:1115-1140` proves 0 typed-buffer allocations at M=8 and M=16, but does not count JS closure allocations (`lagWaveErrAt`), scalar flops or memory-layout trade-offs, and lacks an unoptimized control exceeding the fast-path bound; owner `@automovie/physics`, fix closure/slope waste and add closure/op work-count controls.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses request-scoped `rest`, `restSine`, `restCosine` owned by `lagrangian(plan)`, `timeSine`/`timeCosine` owned by `lagrangian(plan)(t)`, and synchronous scratch buffers (`posScratch`, `normalScratch`, `sineAt`, `cosineAt`, `dyadicOut`) owned by `prepareWaveSum` with no global cache or `WeakMap`. Released when caller drops the prepared handle. No caller callbacks execute during `sampleInto`, so scratch reuse is non-reentrant-safe. Missing proof of zero closure allocations on repeated reads (`prepareWaveSum.ts:1219-1237`) and no full green `unit (engine)` CI pass verifies implementation revision `ce42cc3bea3` (run `52459461403` at `98ac3431c2c5` had 0 Physics failures but 3 Kinematics failures).
     *
     * - satisfied: false
     */
    sampleInto: (
      place: number,
      position: Float64Array | Float32Array,
      positionOffset?: number,
      normal?: Float64Array | Float32Array | null,
      normalOffset?: number,
    ) => void;
  }

  /** A surface prepared once. */
  export interface IPrepared {
    /**
     * Height, normal and particle velocity at world horizontal coordinates.
     *
     * @throws RangeError If the phase or upward normal is unrepresentable,
     *   or the inverse cannot meet its residual target.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/internal/fluid-waves/prepareWaveSum.ts:1158`). Evaluates Eulerian height, upward unit normal and fluid velocity at world `(x, z, t)` strictly from caller-supplied prepared wave parameters and gravity with no subject knowledge, no reaction coupling and no `node:` or `three` imports. Throws `RangeError` when phase, normal, height or inverse residual cannot be certified (`AutoMoviePhysicsFluidWaves.test.ts:199-206`, `prepareWaveSum.test.ts:127-146,702-799`). Implementation revision `ce42cc3bea3` had 0 Physics failures at `98ac3431c2c5` (run `52459461403` job `162284694691`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/internal/fluid-waves/prepareWaveSum.ts:241-428,864-1158` and `prepareWaveSum.test.ts:68-125,525-1176`:
     * - Demand, early exits | used | Skips Newton inversion entirely when `displacedCount === 0` (`sampleFlat`, `prepareWaveSum.ts:942-943`, verified M trig pairs at M=8,16 in `prepareWaveSum.test.ts:1079-1088`), accepts exact zero origin in 1 trial (`prepareWaveSum.test.ts:1032-1037`), and evaluates only displaced waves inside `horizontal()`.
     * - Staging | used | Evaluates `fillPhasesAt(t, timePhasesAt)` once per `at()` call; callers querying many `(x, z)` at one `t` are offered `frame(t)` and `ground(t)`.
     * - Independent groups, cancellation, backpressure, declared motion, simulation, symmetry, repetition, shared topology, selective detail, linear programming, block solves, instancing, GPU costs | inapplicable | Single-point synchronous 2D Eulerian query over one prepared wave sum with no declared motion curve or time-stepped simulation.
     * - Shared results and proofs | used | Shares `sineAt`/`cosineAt` from the converged inverse across normal, height and velocity accumulation (`prepareWaveSum.ts:956-1064`).
     * - Closed forms | used | Evaluates flat seas (`displacedCount === 0`) directly in closed form (`prepareWaveSum.ts:942-943`).
     * - Solving | used | Runs 2x2 damped Newton inversion only for the 2 unknown rest coordinates when `displacedCount > 0` (`prepareWaveSum.ts:346-428`).
     * - Packing, flat expressions, stable order | used | Reads contiguous `Float64Array` wave tables in declared index order; order-invariance proved in `prepareWaveSum.test.ts:590-650,801-835`.
     * - Pruning, active traversal | used | `horizontal()` iterates `displacedArr` (`0..displacedCount-1`) only, skipping flat waves during Newton trials (`prepareWaveSum.test.ts:1090-1113`).
     * - Copy avoidance | unresolved | `horizontal()` allocates a new `{ x, z, xx, xz, zx, zz }` object and `invert()` allocates `{ x, z }` on every Newton step and backtrack trial (`prepareWaveSum.ts:241-271,384-418`); owner `@automovie/physics`, replace with scratch scalars/buffer.
     * - Algebra, shared factors | unresolved | Recomputes `slopeXArr[i] * gradInvScale` and `slopeZArr[i] * gradInvScale` on every call (`prepareWaveSum.ts:900-901,971-972,999-1000`) and evaluates `encloseTrigError` (15th/16th-degree directed-rounding Horner polynomials) per wave on every ordinary call (`prepareWaveSum.ts:314,894,988`); owner `@automovie/physics`, prepack scaled slopes and gate interval trig verification behind a certified O(1) ordinary-angle error bound.
     * - Recurrences, interpolation, polynomial and rational fits, least squares, minimax | rejected | Direct trig evaluation via `writeSineCosine` is required for arbitrary `(x, z, t)` without introducing a domain-limited surrogate or breaking bit parity with `frame`/`ground`.
     * - Analytic derivatives | used | Uses exact 2x2 Gerstner Jacobian `I - sum h_i k_i^T cos(theta_i)` in Newton steps (`prepareWaveSum.ts:261-265`).
     * - Feasible ranges, bounded search, root isolation, stopping at tolerance | used | Requires certified contraction margin `least > 0`, bounds iterations at `MAX_NEWTON = 64` and `MAX_BACKTRACK = 32`, stops at certified residual `<= target` (`PLACE_RATIO * seaScale`, `PHASE / kMaxHi`, `heightTarget`), and resumes refinement if normal cone needs tighter coordinates (`prepareWaveSum.test.ts:768-785,1007-1030`).
     * - Direct extrema, adaptive subdivision | inapplicable | Solves a single-point contraction map rather than interval root isolation.
     * - Fitted bounds, discontinuities, exact fallback | used | O(1) height and scaled normal cone checks fall back to `exactDyadicSum` on cancellation (`prepareWaveSum.test.ts:702-835`).
     * - Final error check once | used | Certifies height within `0.005 * seaScale`, rest error within `target / least`, and normal within `0.5 deg` (`prepareWaveSum.test.ts:590-835`).
     * - Reuse | used | Reuses `prepareWaveSum` packed arrays and synchronous scratch buffers with 0 typed-buffer allocations per call (`prepareWaveSum.test.ts:1007-1155`).
     * - Count | unresolved | `prepareWaveSum.test.ts:986-1175` proves `btTrials in [4, 7]`, 0 typed-buffer allocations and linear M=8 vs 2M=16 trig counts (`<= D*7 + (M-D)`), but does not count `encloseTrigError` Horner calls or per-iteration JS object allocations, and has no still-water (`count === 0`) fast-path control; owner `@automovie/physics`, optimize and add work-count guards for trig-certification calls and JS allocations.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses request-scoped packed `Float64Array` wave tables and synchronous scratch buffers (`timePhasesAt`, `anglesAt`, `sineAt`, `cosineAt`, `evalAnglesAt`, `trig`, `trigErr`, `dyadicOut`, `normalScratch`) owned by `prepareWaveSum` with no global cache or `WeakMap`. Released when caller drops `IPrepared`. Still-water (`count === 0`) still allocates 27 typed arrays (26 `Float64Array`s plus 1 `Int32Array`) in `prepareWaveSum` (`AutoMoviePhysicsFluidWaves.ts:146,165,179`), and `horizontal()`/`invert()` allocate per-trial JS objects (`prepareWaveSum.ts:241-271,384-418`). Also unverified by a full green `unit (engine)` CI pass on implementation revision `ce42cc3bea3`.
     *
     * - satisfied: false
     */
    at: (x: number, z: number, t: number) => ISample;

    /**
     * Bind one film second for repeated world-space height, normal and
     * velocity queries with the same inverse and checks as `at`.
     *
     * @throws RangeError If the time phase is unrepresentable.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/internal/fluid-waves/prepareWaveSum.ts:1159-1162`). Binds one film second `t` from caller-supplied prepared wave parameters with no subject knowledge, reaction coupling, `node:` or `three` imports. Throws `RangeError` eagerly on unrepresentable time phase (`AutoMoviePhysicsFluidWaves.test.ts:104`). Implementation revision `ce42cc3bea3` had 0 Physics failures at `98ac3431c2c5` (run `52459461403` job `162284694691`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/internal/fluid-waves/prepareWaveSum.ts:1159-1162` and `AutoMoviePhysicsFluidWaves.test.ts:86-105`, `prepareWaveSum.test.ts:612-629`:
     * - Staging, shared results and proofs | used | Computes `phases = phasesAt(t)` once per bound second and shares that `Float64Array(count)` across all returned `(x, z)` queries (`prepareWaveSum.ts:1160-1161`).
     * - Demand, early exits | unresolved | Still-water (`count === 0`) still allocates `new Float64Array(0)` and delegates into full `sampleFlat` certification (`prepareWaveSum.ts:227-228,1160`); owner `@automovie/physics`, return constant still-surface reader when `count === 0`.
     * - Independent groups, cancellation, backpressure, declared motion, simulation, symmetry, repetition, shared topology, selective detail, linear programming, block solves, direct extrema, adaptive subdivision, instancing, GPU costs | inapplicable | Delegates each `(x, z)` read to `sample(x, z, t, phases)` over one prepared wave sum with no declared motion curve or simulation.
     * - Recurrences, interpolation, polynomial and rational fits, least squares, minimax | rejected | Direct trig evaluation via `writeSineCosine` preserves bit parity with `at()` and `ground()`.
     * - Closed forms, solving, packing, pruning, active traversal, flat expressions, stable order, analytic derivatives, feasible ranges, bounded search, root isolation, stopping at tolerance, fitted bounds, discontinuities, exact fallback, final error check once | used | Inherits `sample()` closed form for flat seas, damped 2x2 Newton inverse with certified contraction margin, O(1) height/normal cone checks and exact dyadic fallback (`prepareWaveSum.test.ts:612-629,738-747`).
     * - Copy avoidance, algebra, shared factors | unresolved | Inherits `sample()` per-trial `{ x, z, xx, xz, zx, zz }` and `{ x, z }` allocations (`prepareWaveSum.ts:241-271,384-418`), per-query `slope * gradInvScale` multiplication (`prepareWaveSum.ts:900-901,971-972,999-1000`), and per-wave `encloseTrigError` interval polynomials (`prepareWaveSum.ts:314,894,988`); owner `@automovie/physics`, fix in `prepareWaveSum.ts`.
     * - Reuse | used | Retains independent `phases` per bound `t`, preserving bit-identical interleaved multi-frame reads (`AutoMoviePhysicsFluidWaves.test.ts:86-105`, `prepareWaveSum.test.ts:612-629`).
     * - Count | unresolved | No unit test measures `frame(t)` allocation count (`<= 1 Float64Array(M)`) or proves `frame(t)` performs fewer time-phase evaluations than repeated `at(x, z, t)` as a work-count guard vs control; owner `@automovie/physics`, add `frame(t)` phase-count and allocation guard vs `at(x, z, t)`.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Allocates one request-scoped `Float64Array(count)` for time-bound `phases`, reused across all `(x, z)` queries of that bound frame and released when the caller drops the closure; no global cache or `WeakMap`. Interleaved frames at distinct times preserve bit-identical outputs (`prepareWaveSum.test.ts:612-629`). Unsatisfied because `frame(t)` lacks a work-count/allocation test proving phase reuse over repeated `at()` and implementation revision `ce42cc3bea3` lacks a full green `unit (engine)` CI pass.
     *
     * - satisfied: false
     */
    frame: (t: number) => (x: number, z: number) => ISample;

    /**
     * World position of the particle whose rest coordinates are `x`, `z`.
     *
     * @throws RangeError If the phase or horizontal position is unrepresentable.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/internal/fluid-waves/prepareWaveSum.ts:1333-1387`). Evaluates forward Gerstner material-point displacement at `(x, z, t)` strictly from caller-supplied rest coordinates, time and prepared wave parameters with no subject knowledge, reaction coupling, `node:` or `three` imports. Throws `RangeError` atomically on unrepresentable phase or displacement loss (`prepareWaveSum.test.ts:127-146,711-734`). Implementation revision `ce42cc3bea3` had 0 Physics failures at `98ac3431c2c5` (run `52459461403` job `162284694691`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/internal/fluid-waves/prepareWaveSum.ts:1333-1387` and `prepareWaveSum.test.ts:78-81,250-290,711-734,1039-1044`:
     * - Demand | used | Computes position only: skips Jacobian, slope, normal certification and velocity (`prepareWaveSum.ts:1333-1387`).
     * - Early exits | unresolved | Still-water (`count === 0`) still enters `fillPhasesAt`, `phasesOver` and `certifyForwardDisplacement` (`prepareWaveSum.ts:1333-1385`); owner `@automovie/physics`, return `{ x, y: level, z }` directly on zero-wave fast path.
     * - Staging | used | Uses prepacked `kxArr`, `kzArr`, `phaseArr`, `freqArr`, `shiftXArr`, `shiftZArr`, `ampArr`; callers evaluating many frames over fixed rest coordinates use `lagrangian(plan)`.
     * - Independent groups, cancellation, backpressure, declared motion, solving, simulation, symmetry, repetition, shared topology, selective detail, pruning, active traversal, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Single-point closed-form forward trig sum over all prepared waves with no iterative solve, derivative evaluation or simulation.
     * - Closed forms | used | Evaluates closed-form Gerstner particle sum directly with zero inverse trials (`prepareWaveSum.test.ts:1039-1044`).
     * - Packing, flat expressions, stable order, copy avoidance | used | Reads contiguous `Float64Array` wave tables in declared order with 0 typed-buffer allocations (`prepareWaveSum.test.ts:1039-1044`); allocates only the returned `{ x, y, z }` result.
     * - Shared results and proofs | used | Uses combined `writeSineCosine` once per wave for both horizontal shift (`sin`) and vertical height (`cos`).
     * - Algebra, shared factors | unresolved | Runs `encloseTrigError` (15th/16th-degree directed-rounding Horner polynomials) for every wave on every ordinary `particle()` call (`prepareWaveSum.ts:1357`) and calls `writeSineCosine` even for flat waves where `shiftX === 0 && shiftZ === 0` (needing only `cos`); owner `@automovie/physics`, gate interval trig verification behind an O(1) ordinary-angle bound and use `cos` alone when a wave has zero horizontal shift.
     * - Fitted bounds, discontinuities, exact fallback, final error check once | used | O(1) Higham displacement check against `0.005 * seaScale` falls back to `exactDyadicSum` and `twoSumError`, rejecting cancellation and world-addition loss (`prepareWaveSum.test.ts:711-734`).
     * - Reuse | used | Reuses `prepareWaveSum` packed arrays and synchronous scratch buffers with zero wave-object reads after setup (`prepareWaveSum.test.ts:320-340`).
     * - Count | unresolved | `prepareWaveSum.test.ts:1039-1044` proves exactly M trig pairs and 0 typed-buffer allocations at M=8 and M=16, but lacks an unoptimized control and does not count `encloseTrigError` interval evaluations; owner `@automovie/physics`, optimize `encloseTrigError` hot path and add work-count guard.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses request-scoped packed `Float64Array` tables and synchronous scratch buffers (`timePhasesAt`, `anglesAt`, `evalAnglesAt`, `sineAt`, `cosineAt`, `trig`, `trigErr`, `dyadicOut`, `posScratch`) owned by `prepareWaveSum` with no global cache or `WeakMap`. Released when caller drops `IPrepared`. Unsatisfied because zero-wave fast path is absent, hot-path `encloseTrigError` cost is unmeasured, and implementation revision `ce42cc3bea3` has no full green `unit (engine)` CI pass.
     *
     * - satisfied: false
     */
    particle: (x: number, z: number, t: number) => IAutoMovieVector3;

    /**
     * Prepare the particles of rest places, X and Z of each in turn, for many film
     * seconds, and answer what binds one second. The angle of every wave at every
     * place is turned once, so a second asks one sine and cosine for each wave.
     *
     * @throws RangeError If the phase at a place, or of the bound second, is
     *   unrepresentable.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/internal/fluid-waves/prepareWaveSum.ts:1163-1332`). Precomputes rest-place wave `sin/cos` strictly from caller-supplied `(x, z)` rest plan and prepared wave parameters with no subject knowledge, reaction coupling, `node:` or `three` imports. Throws `RangeError` eagerly on unrepresentable rest or time phase. Implementation revision `ce42cc3bea3` had 0 Physics failures at `98ac3431c2c5` (run `52459461403` job `162284694691`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/internal/fluid-waves/prepareWaveSum.ts:1163-1208` and `prepareWaveSum.test.ts:212-246,1115-1140`:
     * - Demand, early exits | unresolved | Still-water (`count === 0`) or empty `plan` still allocates `rest`, `restSine`, `restCosine` and per-frame `timeSine`, `timeCosine` (`prepareWaveSum.ts:1164-1193`); owner `@automovie/physics`, add zero-wave fast path copying `(rx, level, rz)` and `(0, 1, 0)` with zero trig buffers.
     * - Staging, shared results and proofs | used | Factors `sin(k.x + phi - omega*t)` into rest-only `restSine`/`restCosine` (once per plan) and time-only `timeSine`/`timeCosine` (once per frame), cutting multi-frame trig work from `O(F * P * M)` to `O((P + F) * M)` (`prepareWaveSum.test.ts:212-246`).
     * - Independent groups, cancellation, backpressure, declared motion, solving, simulation, symmetry, repetition, shared topology, selective detail, pruning, active traversal, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Deterministic tabular factorization of closed-form Gerstner rest and time phases with no solve or simulation.
     * - Closed forms | used | Exact closed-form trig-difference factorization.
     * - Packing, flat expressions, stable order | used | Stores contiguous `Float64Array` buffers (`rest`, `restSine`, `restCosine`, `timeSine`, `timeCosine`) in declared place and wave order (`prepareWaveSum.test.ts:1115-1140`).
     * - Copy avoidance | used | Copies `plan` once into `rest` so later caller mutation of `plan` cannot corrupt retained frames (`prepareWaveSum.test.ts:240-246`).
     * - Algebra, shared factors | unresolved | Runs `encloseTrigError` (15th/16th-degree interval Horner polynomials) for every `(place, wave)` pair during `lagrangian(plan)` and every wave during `frame(t)` (`prepareWaveSum.ts:1179,1200`), multiplying setup work across large vertex grids; owner `@automovie/physics`, gate interval verification behind an O(1) ordinary-angle bound.
     * - Fitted bounds, discontinuities, exact fallback, final error check once | used | Tracks `maxRestTrigErr` and `maxTimeTrigErr` for O(1) fast-path certification in `sampleInto`, falling back to per-wave exact dyadic replay on ambiguity (`prepareWaveSum.test.ts:708-835`).
     * - Reuse | used | Reuses `prepareWaveSum` packed arrays with zero wave-object reads after setup (`prepareWaveSum.test.ts:212-246`).
     * - Count | unresolved | `prepareWaveSum.test.ts:1115-1140` bounds plan buffers (`<= 3`, `<= 16*P*(M+1)` bytes) and frame buffers (`<= 2`, `<= 16*M` bytes) at M=8 and M=16, but lacks an unoptimized control counting trig calls across F frames x P places vs repeated `particle()` and does not count `encloseTrigError` calls; owner `@automovie/physics`, add multi-frame trig work-count control and optimize trig-error setup.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Owns request-scoped `rest`, `restSine`, `restCosine` for the lifetime of the returned time-binder closure, and per-second `timeSine`/`timeCosine` for the lifetime of each `ILagrangianFrame`; no global cache or `WeakMap`. Caller mutations to `plan` after `lagrangian(plan)` leave the retained closure intact (`prepareWaveSum.test.ts:240-246`). Released on closure drop. Unsatisfied due to missing zero-wave fast path, unmeasured `encloseTrigError` setup work, and no full green `unit (engine)` CI pass on implementation revision `ce42cc3bea3`.
     *
     * - satisfied: false
     */
    lagrangian: (plan: ArrayLike<number>) => (t: number) => ILagrangianFrame;

    /**
     * Bind one film second for repeated world horizontal surface queries.
     *
     * The resulting reads use the same residual target as `at`.
     *
     * @throws RangeError If the bound time gives an unrepresentable phase.
     *   Ground reads can likewise throw for an unrepresentable phase or
     *   normal, or an inverse that cannot meet its target.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/internal/fluid-waves/prepareWaveSum.ts:1388-1495`). Exposes `IAutoMovieMotionGround` (`height`, `normal`, `sample`) at one film second strictly from caller-supplied prepared wave parameters with no subject knowledge, reaction coupling, `node:` or `three` imports. Throws `RangeError` on unrepresentable phase, height, normal or unresolved inverse (`AutoMoviePhysicsFluidWaves.test.ts:199-206`, `prepareWaveSum.test.ts:738-765`). Implementation revision `ce42cc3bea3` had 0 Physics failures at `98ac3431c2c5` (run `52459461403` job `162284694691`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/internal/fluid-waves/prepareWaveSum.ts:1388-1495` and `prepareWaveSum.test.ts:342-364,1046-1113`:
     * - Demand | used | `height()` skips velocity, slope and normal certification, and skips flat `writeSineCosine` via `cos`-only (`prepareWaveSum.test.ts:1090-1113`); `sample()` skips velocity (`withVelocity = false`); `normal()` skips height and velocity (`withVelocity = false, withHeight = false`).
     * - Early exits | unresolved | Still-water (`count === 0`) still allocates `Float64Array(0)` and runs `certifyEulerianHeight`/`resolveCertifiedNormal` on reads (`prepareWaveSum.ts:1388-1495`); owner `@automovie/physics`, add constant still-ground fast path.
     * - Staging, shared results and proofs | used | Computes `phases = phasesAt(t)` once per bound second and `sample()` fuses height and normal in one inverse pass, beating split `height()` + `normal()` (`prepareWaveSum.test.ts:1046-1077`).
     * - Independent groups, cancellation, backpressure, declared motion, simulation, symmetry, repetition, shared topology, selective detail, linear programming, block solves, direct extrema, adaptive subdivision, instancing, GPU costs | inapplicable | Single-point synchronous Eulerian ground reader over one prepared wave sum with no simulation.
     * - Recurrences, interpolation, polynomial and rational fits, least squares, minimax | rejected | Direct trig evaluation preserves bit parity with `at()` and `frame()`.
     * - Closed forms, solving | used | Closed form for flat seas (`displacedCount === 0`), 2x2 damped Newton inverse for displaced seas (`displacedCount > 0`).
     * - Packing, pruning, active traversal, flat expressions, stable order | used | Reads contiguous `Float64Array` wave tables and iterates only `displacedArr` during Newton trials (`prepareWaveSum.test.ts:1090-1113`).
     * - Copy avoidance | unresolved | `ground(t).normal(x, z)` calls `sample(x, z, t, phases, false, false)` (`prepareWaveSum.ts:1486`) which allocates an unused `{ height, normal, velocity }` wrapper every call, and `horizontal()`/`invert()` allocate per-trial JS objects (`prepareWaveSum.ts:241-271,384-418`); owner `@automovie/physics`, avoid wrapper and per-trial object allocations.
     * - Algebra, shared factors | unresolved | Runs `encloseTrigError` (15th/16th-degree interval Horner polynomials) per wave on every `height()`/`normal()`/`sample()` call (`prepareWaveSum.ts:314,894,988,1413,1456`) and recomputes `slope * gradInvScale` per query; owner `@automovie/physics`, gate interval trig verification behind an O(1) ordinary-angle bound and prepack scaled slopes.
     * - Analytic derivatives, feasible ranges, bounded search, root isolation, stopping at tolerance, fitted bounds, discontinuities, exact fallback, final error check once | used | Certified contraction margin, bounded Newton/backtrack, O(1) height and scaled 0.5 deg normal cone checks with exact dyadic fallback (`prepareWaveSum.test.ts:738-835`).
     * - Reuse | used | Binds `phases` once per `ground(t)` (`<= 1 Float64Array(M)`, `<= 8*M` bytes) and allocates 0 typed buffers on subsequent reads, verified against repeated-bind control (`prepareWaveSum.test.ts:1046-1077`).
     * - Count | unresolved | `prepareWaveSum.test.ts:1046-1113` proves fused `sample()` beats split `height()`+`normal()`, height-only skips flat trig pairs, and 0 typed-buffer allocations at M=8 and M=16, but does not count `encloseTrigError` calls or per-call JS object allocations; owner `@automovie/physics`, fix hot-path costs and add controls.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Owns one request-scoped `Float64Array(count)` of time-bound `phases` for the lifetime of the returned `IAutoMovieMotionGround`, sharing `prepareWaveSum` packed arrays and synchronous scratch buffers with no global cache or `WeakMap`. Released when caller drops the ground handle. Reuse over repeated `ground(t)` binds is tested in `prepareWaveSum.test.ts:1046-1077`. Unsatisfied due to missing zero-wave fast path, unmeasured `encloseTrigError` and JS wrapper/trial allocations, and no full green `unit (engine)` CI pass on implementation revision `ce42cc3bea3`.
     *
     * - satisfied: false
     */
    ground: (t: number) => IAutoMovieMotionGround;

    /** Sum of the wave amplitudes, an upper bound in metres above rest. */
    crest: number;

    /** Sum of horizontal displacement amplitudes `Σ (steepness / k)`, an upper bound in metres from rest. */
    reach: number;
  }

  /** Why a surface cannot have the stated waves. */
  export type RefusalKind = "waves" | "steepness" | "spectrum";

  /**
   * Prepare authored waves in the phase convention `k · x - ωt + phase`,
   * with phase zero at a crest. Positions use metres and reads use film seconds.
   * A wave runs by the gravity that is given, in metres per second squared.
   *
   * Nonnegative steepnesses must sum to less than one. In exact arithmetic
   * this gives a globally invertible horizontal map with an upward normal.
   * Waves that no surface can have are told, and the value is then the still
   * surface at the stated level.
   * Eulerian reads resolve the rest coordinates to film position resolution
   * and limit the phase error at the highest wavenumber to film angle
   * resolution. Zero-steepness waves leave those coordinates unchanged.
   *
   * Preparation bounds the whole field by summing the magnitudes of the
   * sinusoid coefficients for height, displacement, slope and velocity.
   * The bounds are conservative over all phases and rely on no cancellation.
   * Preparation and forward reads are linear in the wave count. An inverse
   * trial evaluates only waves with horizontal displacement.
   *
   * @see {@link https://jtessen.people.clemson.edu/reports/papers_files/coursenotes2004.pdf#page=7 | Tessendorf, Simulating Ocean Water (2004), §4.1}
   * @see {@link https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models | Finch, GPU Gems (2004), §1.2.3}
   * Wind seas use the Phillips long-wave cutoff, the fully developed sea
   * tail coefficient 0.0081, and forward cosine-squared directional energy.
   * The shortest wavelength truncates the band. Choppiness scales the horizontal
   * displacement of each wave, which is as great as its amplitude at 1. Where
   * the steepnesses would sum to more than a half, it is limited to that sum,
   * which keeps the horizontal map invertible. A warning then names the
   * greatest choppiness that this sea can have.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/fluid/AutoMoviePhysicsFluidWaves.ts:138-150`, `src/internal/fluid-waves/prepareFluidWaves.ts`). Prepares deep-water Gerstner or Phillips wind-sea surfaces strictly from caller-supplied wave/spectrum definitions and gravity, delegating spectral sampling to `@automovie/geometry` (`AutoMovieGeometrySpectralField.drawSpatial`) and binary64 sign certification to `AutoMovieGeometryBinary64Operations.binary64SumProductsSign`, with no subject knowledge, reaction coupling, `node:` or `three` imports. Refuses inadmissible domains at the first offending axis while returning a usable still fallback at `sea.level` (`AutoMoviePhysicsFluidWaves.test.ts:208-246,349-368`, `prepareFluidWaves.test.ts:69-149,259-360`). Implementation revision `ce42cc3bea3` had 0 Physics failures at `98ac3431c2c5` (run `52459461403` job `162284694691`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `src/internal/fluid-waves/prepareFluidWaves.ts:44-388`, `prepareWaveSum.ts:36-225`, `prepareFluidWaves.test.ts` and `prepareWaveSum.test.ts`:
   * - Demand, early exits | used | Validates gravity, spectrum bounds and wave fields before packing, returning immediately on first fault; wind seas call `drawSpatial` (zero discarded dispersion roots, verified at N=8,16 vs `draw` control in `prepareFluidWaves.test.ts:151-199`).
   * - Staging | used | Precomputes wave frequencies, normalized bearings, slope/reach bounds, contraction margin and flat typed arrays once before playback (`prepareWaveSum.test.ts:320-340`).
   * - Independent groups, cancellation, backpressure, declared motion, solving, simulation, symmetry, repetition, shared topology, selective detail, active traversal, recurrences, analytic derivatives, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Linear one-pass wave admission, bound accumulation and array packing with no iterative solve or simulation.
   * - Closed forms | used | Closed-form deep-water dispersion `sqrt(g * k)` and Phillips spectral density.
   * - Packing, flat expressions, stable order | unresolved | Packs flat `Float64Array` tables in declared order (`<= 27` typed buffers, linear M=8 vs 2M=16 byte growth in `prepareWaveSum.test.ts:986-1175`; `shiftXArr`/`shiftZArr` remain needed by forward and exact fallback paths), but flat seas (`displacedCount === 0`) still allocate zero-filled Jacobian arrays (`jxxArr`/`jxzArr`/`jzxArr`/`jzzArr`, `prepareWaveSum.ts:57-60`) and still-water refusal fallbacks allocate all 27 typed arrays (26 `Float64Array`s plus 1 `Int32Array`, `AutoMoviePhysicsFluidWaves.ts:146`); owner `@automovie/physics`, omit zero Jacobian storage/work on flat seas and add a zero-wave still-surface object.
   * - Copy avoidance, algebra, shared factors | unresolved | Wind-sea lowering (`prepareFluidWaves.ts:116-160`) allocates an intermediate `IWave[]`, converts `k -> length = 2*pi/k` and `phase -> degrees`, then recursively calls `prepareFluidWaves`, recomputing `2*pi/length`, re-normalizing `direction` via `hypot` and converting degrees back to radians; `prepareFluidWaves` also constructs `IFluidWave[]` objects only for `prepareWaveSum` to immediately unpack them into `Float64Array`s (`prepareFluidWaves.ts:322-339`, `prepareWaveSum.ts:81-130`); owner `@automovie/physics`, lower wind seas directly into packed arrays without recursive re-validation/re-conversion.
   * - Pruning, feasible ranges, fitted bounds, discontinuities, exact fallback | used | Fast outward binary64 steepness interval skips exact dyadic accumulator when `steepnessUpper < 1` (1 read per wave at N=8,16 in `prepareFluidWaves.test.ts:362-380`), falling back to `createExactSteepness` only on near-unit ambiguity and separating authored dyadic admission from packed contraction margin via `binary64SumProductsSign` (`prepareFluidWaves.test.ts:259-404`).
   * - Final error check once | used | Enforces exact `< 1` steepness sum, finite binary64 upper bounds and dimensional rescaling (`AutoMoviePhysicsFluidWaves.test.ts:248-307`, `prepareFluidWaves.test.ts:212-233`).
   * - Reuse | used | Uses shared `@automovie/geometry` `AutoMovieGeometrySpectralField.drawSpatial` and `AutoMovieGeometryBinary64Operations.binary64SumProductsSign` directly with no global cache.
   * - Count | unresolved | `prepareFluidWaves.test.ts:151-199,362-380` and `prepareWaveSum.test.ts:986-1175` verify zero extra dispersion roots, single-read steepness filter, and linear typed-buffer bytes at M=8 and M=16, but no test bounds intermediate `IWave`/`IFluidWave` allocations on wind-sea lowering or refusal-fallback allocations; owner `@automovie/physics`, eliminate double conversion and add allocation guard.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Calls `@automovie/geometry` spectral and exact-sign primitives directly and prepares request-scoped `Float64Array` wave tables once per `prepare()` call with no global cache or `WeakMap`. Released when caller drops `IPrepared`. Unsatisfied because wind-sea lowering performs duplicate intermediate `IWave` conversion/re-validation (`prepareFluidWaves.ts:116-160`), flat/still surfaces over-allocate 27 typed arrays (26 `Float64Array`s plus 1 `Int32Array`) and zero-filled Jacobian arrays (`prepareWaveSum.ts:43-60,183`), and implementation revision `ce42cc3bea3` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
   */
  export function prepare(
    sea: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
    gravity: number,
  ): IAutoMovieResult<IPrepared, IAutoMovieGeometryKernelError<RefusalKind>> {
    const result = prepareFluidWaves(sea, gravity);
    return result.success
      ? result
      : {
          success: false,
          value: prepareWaveSum(sea.level, 0, 0, 0, []),
          errors: [describeKernelRefusal(result)],
        };
  }

  /**
   * Prepare the surface of a declared environment water body (`#8829`).
   *
   * When `water.waves` is absent, returns a still horizontal surface at `water.height`.
   * When `water.waves` is present, its wave law runs about `water.height + water.waves.level`
   * in the water's local frame, falling back to the still surface at `water.height` if refused.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/fluid/AutoMoviePhysicsFluidWaves.ts:159-181`). Adapts a caller-supplied `IAutoMovieEnvironmentWater` declaration and caller gravity to `prepareFluidWaves` at offset `water.height + water.waves.level`, returning a still surface at `water.height` when `water.waves` is absent or refused (`AutoMoviePhysicsFluidWaves.test.ts:371-425`). No subject knowledge, reaction coupling, `node:` or `three` imports. Implementation revision `ce42cc3bea3` had 0 Physics failures at `98ac3431c2c5` (run `52459461403` job `162284694691`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `src/fluid/AutoMoviePhysicsFluidWaves.ts:159-181` and `AutoMoviePhysicsFluidWaves.test.ts:371-425`:
   * - Demand, early exits | unresolved | When `water.waves === undefined`, skips `prepareFluidWaves`, but still calls `prepareWaveSum(water.height, 0, 0, 0, [])` (`AutoMoviePhysicsFluidWaves.ts:165,179`), which allocates 27 typed arrays (26 `Float64Array`s: 21 length-0 + 5 scratch, plus 1 `Int32Array`) and runs `certifyEulerianHeight`/`resolveCertifiedNormal`/`certifyForwardDisplacement` on every still-water read; owner `@automovie/physics`, return a zero-allocation constant still-surface `IPrepared`.
   * - Staging, closed forms, pruning, feasible ranges, fitted bounds, discontinuities, exact fallback, final error check once | used | Delegates wavy water (`water.waves !== undefined`) to `prepareFluidWaves` at offset `water.height + water.waves.level` with exact steepness/bound checks.
   * - Packing, flat expressions, stable order, copy avoidance, algebra, shared factors | unresolved | Inherits `prepareFluidWaves` wind-sea double conversion (`prepareFluidWaves.ts:116-160`), flat-sea/still-water typed-array over-allocation (`prepareWaveSum.ts:43-60`) and hot-path `encloseTrigError`/per-trial allocation costs.
   * - Independent groups, shared results and proofs, cancellation, backpressure, declared motion, solving, simulation, symmetry, repetition, shared topology, selective detail, active traversal, recurrences, analytic derivatives, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Thin water-body adapter delegating wavy surfaces to `prepareFluidWaves` and still surfaces to a constant plane.
   * - Reuse | used | Delegates wavy water directly to `prepareFluidWaves` with no global cache or duplicate solver implementation.
   * - Count | unresolved | `AutoMoviePhysicsFluidWaves.test.ts:371-425` verifies still/wavy/refused values only; zero work-count or allocation guard tests exist for `prepareWater` (neither proving zero wave-prep allocations on still water nor comparing wavy vs still setup cost); owner `@automovie/physics`, add still-water fast path and allocation/work-count guard tests.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses `prepareFluidWaves` directly for wavy water and creates a request-scoped `IPrepared` with no global cache or `WeakMap`. Unsatisfied because still water (`water.waves === undefined`) and refusal fallbacks still allocate 27 typed arrays (26 `Float64Array`s plus 1 `Int32Array`) via `prepareWaveSum(..., [])`, wavy water inherits `prepareFluidWaves` double conversion, no work-count test guards `prepareWater`, and implementation revision `ce42cc3bea3` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
   */
  export function prepareWater(
    water: IAutoMovieEnvironmentWater,
    gravity: number,
  ): IAutoMovieResult<IPrepared, IAutoMovieGeometryKernelError<RefusalKind>> {
    if (water.waves === undefined) {
      return {
        success: true,
        value: prepareWaveSum(water.height, 0, 0, 0, []),
      };
    }
    const sea: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea = {
      ...water.waves,
      level: water.height + water.waves.level,
    };
    const result = prepareFluidWaves(sea, gravity);
    return result.success
      ? result
      : {
          success: false,
          value: prepareWaveSum(water.height, 0, 0, 0, []),
          errors: [describeKernelRefusal(result)],
        };
  }
}
