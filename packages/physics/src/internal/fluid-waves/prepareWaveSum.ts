import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFluidWave } from "./IFluidWave";
import type { IFluidWavesPlanPoint } from "./IFluidWavesPlanPoint";
import type { IWaveWorkCounters } from "./IWaveWorkCounters";
import { checkedWavePhase } from "./checkedWavePhase";
import { encloseSineError } from "./encloseSineError";
import { lowerDiv } from "./lowerDiv";
import { lowerProduct } from "./lowerProduct";
import { upperHypot2 } from "./upperHypot2";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

/**
 * Bind admitted waves into the Eulerian, Lagrangian and ground readers.
 *
 * The inverse finds a rest coordinate within `PLACE_RATIO * seaScale` and the
 * phase of the highest wavenumber within `PHASE` radians, scaled by the
 * packed contraction margin `least <= 1 - Σ ||h_i|| ||k_i||`. All tolerances
 * scale linearly with the sea's length scale `seaScale`.
 */
export function prepareWaveSum(
  level: number,
  crest: number,
  steepness: number,
  maximumWavenumber: number,
  waves: readonly IFluidWave[],
  suppliedReach?: number,
  minimumMargin?: number,
  counters?: IWaveWorkCounters,
): AutoMoviePhysicsFluidWaves.IPrepared {
  const count: number = waves.length;
  const ampArr = new Float64Array(count);
  const kxArr = new Float64Array(count);
  const kzArr = new Float64Array(count);
  const phaseArr = new Float64Array(count);
  const freqArr = new Float64Array(count);
  const shiftXArr = new Float64Array(count);
  const shiftZArr = new Float64Array(count);
  const slopeXArr = new Float64Array(count);
  const slopeZArr = new Float64Array(count);
  const riseRateArr = new Float64Array(count);
  const travelXArr = new Float64Array(count);
  const travelZArr = new Float64Array(count);
  // Actual packed horizontal Jacobian coefficients `h_i k_i^T` (retaining both off-diagonals).
  const jxxArr = new Float64Array(count);
  const jxzArr = new Float64Array(count);
  const jzxArr = new Float64Array(count);
  const jzzArr = new Float64Array(count);
  const displacedList: number[] = [];
  let reach: number = suppliedReach ?? 0;
  let slopeHi: number = 0;
  let reachHi: number = 0;
  let displacedKMaxHi: number = 0;
  let kMaxHi: number = maximumWavenumber;
  let omegaMax: number = 0;
  let phaseMax: number = 0;
  let allDisplacedZeroPhase: boolean = true;
  for (let i: number = 0; i < count; ++i) {
    const wave: IFluidWave = waves[i]!;
    ampArr[i] = wave.amplitude;
    kxArr[i] = wave.kx;
    kzArr[i] = wave.kz;
    phaseArr[i] = wave.phase;
    freqArr[i] = wave.frequency;
    shiftXArr[i] = wave.shiftX;
    shiftZArr[i] = wave.shiftZ;
    slopeXArr[i] = wave.slopeX;
    slopeZArr[i] = wave.slopeZ;
    riseRateArr[i] = wave.riseRate;
    travelXArr[i] = wave.travelX;
    travelZArr[i] = wave.travelZ;
    jxxArr[i] = wave.shiftX * wave.kx;
    jxzArr[i] = wave.shiftX * wave.kz;
    jzxArr[i] = wave.shiftZ * wave.kx;
    jzzArr[i] = wave.shiftZ * wave.kz;
    const dx: number = shiftXArr[i]!;
    const dz: number = shiftZArr[i]!;
    const kNormHi: number = upperHypot2(wave.kx, wave.kz);
    if (kNormHi > kMaxHi) kMaxHi = kNormHi;
    if (dx !== 0 || dz !== 0) {
      displacedList.push(i);
      const shiftNormHi: number = upperHypot2(dx, dz);
      reachHi = upperSum(reachHi, shiftNormHi);
      if (kNormHi > displacedKMaxHi) displacedKMaxHi = kNormHi;
      const absOmega: number = Math.abs(wave.frequency);
      if (absOmega > omegaMax) omegaMax = absOmega;
      const absPhase: number = Math.abs(wave.phase);
      if (absPhase > phaseMax) phaseMax = absPhase;
      if (wave.phase !== 0) allDisplacedZeroPhase = false;
    }
    if (suppliedReach === undefined) reach += AutoMovieGeometryMath.hypot(dx, dz);
    slopeHi = upperSum(slopeHi, upperHypot2(slopeXArr[i]!, slopeZArr[i]!));
  }
  const displacedArr = Int32Array.from(displacedList);
  const displacedCount: number = displacedArr.length;
  // Tessendorf, eqs. 29–30. A rest-position error d changes each phase
  // by at most |k| d, which can move the normal even for sub-millimetre d.
  // Scale position and height tolerances with the sea's vertical crest height
  // (`crest`, always > 0 for admitted waves) so all tolerances rescale linearly
  // with length units without being inflated by flat ultra-long wavelengths.
  const least: number = minimumMargin ?? Math.max(0, lowerSum(1, -steepness));
  const seaScale: number = crest > 0
    ? crest
    : kMaxHi > 0
      ? lowerDiv(1, kMaxHi)
      : 1;
  const steepnessHi: number = Math.max(steepness, upperSum(1, -least));
  // Downward-rounded acceptance target: any certified residual <= target strictly
  // meets the real position, phase, height, and unit-normal error budgets.
  const tolerance: number = lowerProduct(
    least,
    Math.min(lowerProduct(PLACE_RATIO, seaScale), lowerDiv(PHASE, kMaxHi)),
  );
  const heightTarget: number = lowerDiv(
    lowerProduct(least, lowerProduct(SURFACE_RATIO, seaScale)),
    slopeHi,
  );
  const normalTarget: number = lowerDiv(
    lowerProduct(lowerProduct(least, least), SURFACE_RATIO),
    upperProduct(upperSum(slopeHi, steepnessHi), kMaxHi),
  );
  const target: number = Math.min(tolerance, heightTarget, normalTarget);
  const sumFactor: number = upperProduct(displacedCount + 2, UNIT_ROUND_HI);
  const gammaSumHi: number =
    sumFactor < 1
      ? upperDiv(sumFactor, lowerSum(1, -sumFactor))
      : Infinity;
  const sumUnderflowHi: number = upperProduct(16 * (displacedCount + 2), Number.MIN_VALUE);
  // Each synchronous inversion ends at its last horizontal evaluation,
  // including when the initial residual already passes. Only displaced
  // waves write sineAt/cosineAt, anglesAt holds the synchronous phase
  // buffer for the active read, and timePhasesAt avoids allocating a
  // time-phase buffer on synchronous at()/particle() calls. No result
  // retains these scratch arrays.
  const sineAt = new Float64Array(displacedCount === 0 ? 0 : count);
  const cosineAt = new Float64Array(sineAt.length);
  const anglesAt = new Float64Array(count);
  const timePhasesAt = new Float64Array(count);
  const trig = new Float64Array(2);
  const fillPhasesAt = (t: number, out: Float64Array): Float64Array => {
    for (let i: number = 0; i < count; ++i)
      out[i] = checkedWavePhase(phaseArr[i]! - freqArr[i]! * t);
    return out;
  };
  const phasesAt = (t: number): Float64Array =>
    fillPhasesAt(t, new Float64Array(count));
  const phasesOver = (
    x: number,
    z: number,
    phases: Float64Array,
  ): Float64Array => {
    for (let i: number = 0; i < count; ++i)
      anglesAt[i] = checkedWavePhase(kxArr[i]! * x + kzArr[i]! * z + phases[i]!);
    return anglesAt;
  };

  interface IPackedHorizontal {
    readonly x: number;
    readonly z: number;
    readonly xx: number;
    readonly xz: number;
    readonly zx: number;
    readonly zz: number;
  }

  function horizontal(
    offset: IFluidWavesPlanPoint,
    phases: Float64Array,
  ): IPackedHorizontal {
    if (counters !== undefined) {
      ++counters.horizontalEvaluations;
      ++counters.jacobians;
    }
    let x: number = 0;
    let z: number = 0;
    let xx: number = 1;
    let xz: number = 0;
    let zx: number = 0;
    let zz: number = 1;
    const ox: number = offset.x;
    const oz: number = offset.z;
    for (let d: number = 0; d < displacedCount; ++d) {
      const i: number = displacedArr[d]!;
      const angle: number = phases[i]! + kxArr[i]! * ox + kzArr[i]! * oz;
      writeSineCosine(angle, trig, 0);
      if (counters !== undefined) ++counters.trigPairs;
      const sine: number = trig[0]!;
      const cosine: number = trig[1]!;
      sineAt[i] = sine;
      cosineAt[i] = cosine;
      x += shiftXArr[i]! * sine;
      z += shiftZArr[i]! * sine;
      xx -= jxxArr[i]! * cosine;
      xz -= jxzArr[i]! * cosine;
      zx -= jzxArr[i]! * cosine;
      zz -= jzzArr[i]! * cosine;
    }
    return { x: ox - x, z: oz - z, xx, xz, zx, zz };
  }

  /**
   * Certify that the true packed residual at `offset` cannot exceed `target`, accounting for
   * phase rounding, summation cancellation, underflow, and independent interval-trig bounds.
   * Returns `"accept"`, `"retry"` (residual alone is close enough that another Newton step may
   * certify), or `"unresolved"` (the irreducible rounding/cancellation floor already exceeds `target`).
   */
  function certifyCandidate(
    offset: IFluidWavesPlanPoint,
    state: IPackedHorizontal,
    phases: Float64Array,
    queryX: number,
    queryZ: number,
    queryTime: number,
  ): "accept" | "retry" | "unresolved" {
    if (counters !== undefined) ++counters.acceptanceChecks;
    // Exact zero-phase origin identity: every angle is exact 0, sin(0) = 0 is exact,
    // and every shift product is exact 0 (already gated on certified `least > 0`).
    if (
      allDisplacedZeroPhase &&
      queryX === 0 &&
      queryZ === 0 &&
      queryTime === 0 &&
      offset.x === 0 &&
      offset.z === 0
    )
      return "accept";
    const normX: number = upperHypot2(queryX, queryZ);
    const normO: number = upperHypot2(offset.x, offset.z);
    const phaseMag: number = upperSum(
      upperSum(phaseMax, upperProduct(omegaMax, Math.abs(queryTime))),
      upperProduct(displacedKMaxHi, upperSum(normX, normO)),
    );
    const phaseErr: number = upperSum(
      upperProduct(GAMMA_10_HI, phaseMag),
      PHASE_UNDERFLOW_HI,
    );
    const baseSumErr: number = upperSum(
      upperProduct(gammaSumHi, upperSum(normO, reachHi)),
      sumUnderflowHi,
    );
    const floorErr: number = upperSum(baseSumErr, upperProduct(reachHi, phaseErr));
    if (!(floorErr <= target)) return "unresolved";
    const resHi: number = upperHypot2(state.x, state.z);
    if (!(upperSum(resHi, floorErr) <= target)) return "retry";
    // Only candidates passing the O(1) floor check run the independent interval trig certification.
    let maxTrigErr: number = 0;
    const ox: number = offset.x;
    const oz: number = offset.z;
    for (let d: number = 0; d < displacedCount; ++d) {
      const i: number = displacedArr[d]!;
      if (counters !== undefined) ++counters.certifiedTrigChecks;
      const angle: number = phases[i]! + kxArr[i]! * ox + kzArr[i]! * oz;
      const err: number = encloseSineError(angle, sineAt[i]!);
      if (!(err < Infinity)) return "unresolved";
      if (err > maxTrigErr) maxTrigErr = err;
    }
    const trigSumErr: number = upperSum(
      upperProduct(
        gammaSumHi,
        upperSum(normO, upperProduct(reachHi, upperSum(1, maxTrigErr))),
      ),
      sumUnderflowHi,
    );
    const irreducibleErr: number = upperSum(
      trigSumErr,
      upperProduct(reachHi, upperSum(phaseErr, maxTrigErr)),
    );
    if (!(irreducibleErr <= target)) return "unresolved";
    return upperSum(resHi, irreducibleErr) <= target ? "accept" : "retry";
  }

  // Contraction proof via `S = Σ ||h_i|| ||k_i|| <= 1 - least < 1` guarantees a unique
  // fixed point and rest error `<= ||F|| / least` without requiring a symmetric Jacobian.
  let invXX: number = 1;
  let invXZ: number = 0;
  let invZX: number = 0;
  let invZZ: number = 1;
  function invert(
    phases: Float64Array,
    queryX: number,
    queryZ: number,
    queryTime: number,
  ): IFluidWavesPlanPoint {
    let offset: IFluidWavesPlanPoint = { x: 0, z: 0 };
    if (displacedCount === 0) {
      invXX = 1;
      invXZ = 0;
      invZX = 0;
      invZZ = 1;
      return offset;
    }
    // Fail closed before evaluating or accepting even a zero residual when the packed
    // contraction bound is not certified strictly below one.
    if (!(least > 0) || !(target > 0)) {
      if (counters !== undefined) ++counters.unresolvedInversions;
      throw new RangeError(
        "The fluid surface inverse could not resolve the rest coordinates and the wave phase.",
      );
    }
    let state: IPackedHorizontal = horizontal(offset, phases);
    let residual: number = AutoMovieGeometryMath.hypot(state.x, state.z);
    // The Newton iterates can overflow, and an overflowed residual ends the search.
    search: for (let iter: number = 0; iter < MAX_NEWTON && residual < Infinity; ++iter) {
      if (residual <= target) {
        const verdict = certifyCandidate(offset, state, phases, queryX, queryZ, queryTime);
        if (verdict === "accept") {
          invXX = state.xx;
          invXZ = state.xz;
          invZX = state.zx;
          invZZ = state.zz;
          return offset;
        }
        if (verdict === "unresolved") break;
      }
      const determinant: number = state.xx * state.zz - state.xz * state.zx;
      if (determinant > 0) {
        const stepX: number =
          (state.zz * state.x - state.xz * state.z) / determinant;
        const stepZ: number =
          (state.xx * state.z - state.zx * state.x) / determinant;
        // A near-singular Jacobian overflows the Newton step.
        if (Math.abs(stepX) < Infinity && Math.abs(stepZ) < Infinity) {
          for (
            let backtrack: number = 0, scale: number = 1;
            backtrack < MAX_BACKTRACK && scale > 0;
            ++backtrack, scale *= 0.5
          ) {
            if (backtrack > 0 && counters !== undefined) ++counters.backtracks;
            const next: IFluidWavesPlanPoint = {
              x: offset.x - scale * stepX,
              z: offset.z - scale * stepZ,
            };
            if (next.x === offset.x && next.z === offset.z) break;
            const candidate: IPackedHorizontal = horizontal(next, phases);
            const error: number = AutoMovieGeometryMath.hypot(
              candidate.x,
              candidate.z,
            );
            if (error < (1 - scale / 4) * residual || error <= target) {
              offset = next;
              state = candidate;
              residual = error;
              continue search;
            }
          }
        }
      }
      break;
    }
    if (counters !== undefined) ++counters.unresolvedInversions;
    throw new RangeError(
      "The fluid surface inverse could not resolve the rest coordinates and the wave phase.",
    );
  }

  function sampleFlat(
    x: number,
    z: number,
    timePhases: Float64Array,
    withVelocity: boolean,
    withHeight: boolean,
  ): AutoMoviePhysicsFluidWaves.ISample {
    let height: number = level;
    let nx: number = 0;
    let nz: number = 0;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const angle: number = checkedWavePhase(
        kxArr[i]! * x + kzArr[i]! * z + timePhases[i]!,
      );
      writeSineCosine(angle, trig, 0);
      if (counters !== undefined) ++counters.trigPairs;
      const sine: number = trig[0]!;
      const cosine: number = trig[1]!;
      if (withHeight) height += ampArr[i]! * cosine;
      nx += slopeXArr[i]! * sine;
      nz += slopeZArr[i]! * sine;
      if (withVelocity) {
        vx += travelXArr[i]! * cosine;
        vy += riseRateArr[i]! * sine;
        vz += travelZArr[i]! * cosine;
      }
    }
    const scale: number = Math.max(1, Math.abs(nx), Math.abs(nz));
    nx /= scale;
    const ny: number = 1 / scale;
    nz /= scale;
    const norm: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
    const up: number = ny / norm;
    if (up > 0)
      return {
        height,
        normal: { x: nx / norm, y: up, z: nz / norm },
        velocity: withVelocity ? { x: vx, y: vy, z: vz } : ZERO_VELOCITY,
      };
    throw new RangeError("The upward fluid surface normal is unrepresentable.");
  }

  function sample(
    x: number,
    z: number,
    t: number,
    timePhases: Float64Array,
    withVelocity: boolean = true,
    withHeight: boolean = true,
  ): AutoMoviePhysicsFluidWaves.ISample {
    if (displacedCount === 0)
      return sampleFlat(x, z, timePhases, withVelocity, withHeight);
    const phases: Float64Array = phasesOver(x, z, timePhases);
    const offset: IFluidWavesPlanPoint = invert(phases, x, z, t);
    let height: number = level;
    let hx: number = 0;
    let hz: number = 0;
    // Flat waves (shiftX === 0 && shiftZ === 0) have zero horizontal Jacobian terms,
    // so invXX/invXZ/invZX/invZZ from the last accepted horizontal evaluation inside
    // invert are exact for both all-displaced and mixed seas.
    const xx: number = invXX;
    const xz: number = invXZ;
    const zx: number = invZX;
    const zz: number = invZZ;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    if (displacedCount === count) {
      for (let i: number = 0; i < count; ++i) {
        const sine: number = sineAt[i]!;
        const cosine: number = cosineAt[i]!;
        if (withHeight) height += ampArr[i]! * cosine;
        hx -= slopeXArr[i]! * sine;
        hz -= slopeZArr[i]! * sine;
        if (withVelocity) {
          vx += travelXArr[i]! * cosine;
          vy += riseRateArr[i]! * sine;
          vz += travelZArr[i]! * cosine;
        }
      }
    } else {
      for (let i: number = 0; i < count; ++i) {
        let sine: number;
        let cosine: number;
        if (shiftXArr[i] === 0 && shiftZArr[i] === 0) {
          const angle: number = checkedWavePhase(
            phases[i]! + kxArr[i]! * offset.x + kzArr[i]! * offset.z,
          );
          writeSineCosine(angle, trig, 0);
          if (counters !== undefined) ++counters.trigPairs;
          sine = trig[0]!;
          cosine = trig[1]!;
        } else {
          sine = sineAt[i]!;
          cosine = cosineAt[i]!;
        }
        if (withHeight) height += ampArr[i]! * cosine;
        hx -= slopeXArr[i]! * sine;
        hz -= slopeZArr[i]! * sine;
        if (withVelocity) {
          vx += travelXArr[i]! * cosine;
          vy += riseRateArr[i]! * sine;
          vz += travelZArr[i]! * cosine;
        }
      }
    }
    // Scale the cross product (∂P/∂z × ∂P/∂x) using actual packed off-diagonals
    // `xz` and `zx` before normalizing so finite slopes cannot overflow.
    const scale: number = Math.max(1, Math.abs(hx), Math.abs(hz));
    const scaledHx: number = hx / scale;
    const scaledHz: number = hz / scale;
    const nx: number = zx * scaledHz - zz * scaledHx;
    const ny: number = (xx * zz - xz * zx) / scale;
    const nz: number = xz * scaledHx - xx * scaledHz;
    const norm: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
    const up: number = ny / norm;
    if (up > 0)
      return {
        height,
        normal: { x: nx / norm, y: up, z: nz / norm },
        velocity: withVelocity ? { x: vx, y: vy, z: vz } : ZERO_VELOCITY,
      };
    throw new RangeError("The upward fluid surface normal is unrepresentable.");
  }

  return {
    crest,
    reach,
    at: (x, z, t) => sample(x, z, t, fillPhasesAt(t, timePhasesAt)),
    frame: (t) => {
      const phases = phasesAt(t);
      return (x, z) => sample(x, z, t, phases);
    },
    lagrangian: (plan) => {
      // The rest places stay, so the angle of each wave there is turned once and every
      // second only adds the angle of its time.
      const rest: Float64Array = Float64Array.from(plan);
      const places: number = Math.floor(rest.length / 2);
      const restSine = new Float64Array(places * count);
      const restCosine = new Float64Array(places * count);
      for (let place: number = 0; place < places; ++place)
        for (let i: number = 0; i < count; ++i) {
          const angle: number = checkedWavePhase(
            kxArr[i]! * rest[2 * place]! + kzArr[i]! * rest[2 * place + 1]! +
              phaseArr[i]!,
          );
          writeSineCosine(angle, trig, 0);
          if (counters !== undefined) ++counters.trigPairs;
          restSine[place * count + i] = trig[0]!;
          restCosine[place * count + i] = trig[1]!;
        }
      return (t) => {
        const timeSine = new Float64Array(count);
        const timeCosine = new Float64Array(count);
        for (let i: number = 0; i < count; ++i) {
          const angle: number = checkedWavePhase(freqArr[i]! * t);
          writeSineCosine(angle, trig, 0);
          if (counters !== undefined) ++counters.trigPairs;
          timeSine[i] = trig[0]!;
          timeCosine[i] = trig[1]!;
        }
        return {
          sampleInto: (
            place: number,
            position: Float64Array | Float32Array,
            positionOffset: number = 0,
            normal: Float64Array | Float32Array | null = null,
            normalOffset: number = 0,
          ): void => {
            let px: number = rest[2 * place]!;
            let py: number = level;
            let pz: number = rest[2 * place + 1]!;
            const base: number = place * count;
            if (normal === null) {
              for (let i: number = 0; i < count; ++i) {
                const s: number = restSine[base + i]!;
                const c: number = restCosine[base + i]!;
                const sine: number = s * timeCosine[i]! - c * timeSine[i]!;
                px -= shiftXArr[i]! * sine;
                py += ampArr[i]! * (c * timeCosine[i]! + s * timeSine[i]!);
                pz -= shiftZArr[i]! * sine;
              }
              writePosition(position, positionOffset, px, py, pz);
              return;
            }
            let hx: number = 0;
            let hz: number = 0;
            let xx: number = 1;
            let xz: number = 0;
            let zx: number = 0;
            let zz: number = 1;
            for (let i: number = 0; i < count; ++i) {
              const s: number = restSine[base + i]!;
              const c: number = restCosine[base + i]!;
              const sine: number = s * timeCosine[i]! - c * timeSine[i]!;
              const cosine: number = c * timeCosine[i]! + s * timeSine[i]!;
              px -= shiftXArr[i]! * sine;
              py += ampArr[i]! * cosine;
              pz -= shiftZArr[i]! * sine;
              hx -= slopeXArr[i]! * sine;
              hz -= slopeZArr[i]! * sine;
              xx -= jxxArr[i]! * cosine;
              xz -= jxzArr[i]! * cosine;
              zx -= jzxArr[i]! * cosine;
              zz -= jzzArr[i]! * cosine;
            }
            const scale: number = Math.max(1, Math.abs(hx), Math.abs(hz));
            const scaledHx: number = hx / scale;
            const scaledHz: number = hz / scale;
            const nx: number = zx * scaledHz - zz * scaledHx;
            const ny: number = (xx * zz - xz * zx) / scale;
            const nz: number = xz * scaledHx - xx * scaledHz;
            const norm: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
            const up: number = ny / norm;
            // A steep slope can underflow the upward part, also where the values are held in fewer digits.
            const upright: boolean = asHeld(normal, up) > 0;
            if (!upright)
              throw new RangeError(
                "The upward fluid surface normal is unrepresentable.",
              );
            writePosition(position, positionOffset, px, py, pz);
            normal[normalOffset] = nx / norm;
            normal[normalOffset + 1] = up;
            normal[normalOffset + 2] = nz / norm;
          },
        };
      };
    },
    particle: (x, z, t) => {
      const phases: Float64Array = phasesOver(
        x,
        z,
        fillPhasesAt(t, timePhasesAt),
      );
      let px: number = x;
      let py: number = level;
      let pz: number = z;
      for (let i: number = 0; i < count; ++i) {
        writeSineCosine(phases[i]!, trig, 0);
        if (counters !== undefined) ++counters.trigPairs;
        const sine: number = trig[0]!;
        px -= shiftXArr[i]! * sine;
        py += ampArr[i]! * trig[1]!;
        pz -= shiftZArr[i]! * sine;
      }
      // Summed horizontal shifts can overflow far from the origin.
      if (
        AutoMovieGeometryMath.overflowsBinary64(px) ||
        AutoMovieGeometryMath.overflowsBinary64(pz)
      )
        throw new RangeError("The fluid particle position is unrepresentable.");
      return { x: px, y: py, z: pz };
    },
    ground: (t) => {
      const phases: Float64Array = phasesAt(t);
      return {
        height: (x, z) => {
          if (displacedCount === 0) {
            let height: number = level;
            for (let i: number = 0; i < count; ++i) {
              if (counters !== undefined) ++counters.trigPairs;
              height += ampArr[i]! * AutoMovieGeometryMath.cos(
                checkedWavePhase(kxArr[i]! * x + kzArr[i]! * z + phases[i]!),
              );
            }
            return height;
          }
          const angles: Float64Array = phasesOver(x, z, phases);
          const offset: IFluidWavesPlanPoint = invert(angles, x, z, t);
          let height: number = level;
          for (let i: number = 0; i < count; ++i) {
            let cosine: number;
            if (shiftXArr[i] === 0 && shiftZArr[i] === 0) {
              if (counters !== undefined) ++counters.trigPairs;
              cosine = AutoMovieGeometryMath.cos(
                checkedWavePhase(angles[i]! + kxArr[i]! * offset.x + kzArr[i]! * offset.z),
              );
            } else {
              cosine = cosineAt[i]!;
            }
            height += ampArr[i]! * cosine;
          }
          return height;
        },
        normal: (x, z) => sample(x, z, t, phases, false, false).normal,
        sample: (x, z) => {
          const { height, normal } = sample(x, z, t, phases, false, true);
          return { height, normal };
        },
      };
    },
  };
}

/** Shared placeholder velocity never returned to ground() callers. */
const ZERO_VELOCITY: AutoMoviePhysicsFluidWaves.ISample["velocity"] = Object.freeze({ x: 0, y: 0, z: 0 });

/** Unit roundoff `u = 2^-53` for binary64 error bounds. */
const UNIT_ROUND_HI: number = Number.EPSILON / 2;

/** Outward-rounded `γ(10) = 10u / (1 - 10u)` for phase-assembly error bounds. */
const GAMMA_10_HI: number = upperDiv(
  upperProduct(10, UNIT_ROUND_HI),
  lowerSum(1, -upperProduct(10, UNIT_ROUND_HI)),
);

/** Underflow allowance for phase assembly. */
const PHASE_UNDERFLOW_HI: number = 16 * Number.MIN_VALUE;

/** Maximum Newton iterations for horizontal Gerstner rest-coordinate inversion. */
const MAX_NEWTON: number = 64;

/** Maximum backtracking halvings per Newton step (bounds singular/non-descending steps instead of 1074 subnormal halvings). */
const MAX_BACKTRACK: number = 32;

/** A number as a buffer holds it, which is infinite beyond 3.4e38 in binary32. */
function asHeld(buffer: Float64Array | Float32Array, value: number): number {
  return buffer instanceof Float32Array ? Math.fround(value) : value;
}

/** Write a point as a whole or, where the buffer cannot hold it, nothing of it. */
function writePosition(
  position: Float64Array | Float32Array,
  offset: number,
  x: number,
  y: number,
  z: number,
): void {
  // The displacement is bounded, and the rest coordinates and the format of the buffer are the caller's.
  if (
    AutoMovieGeometryMath.overflowsBinary64(asHeld(position, x)) ||
    AutoMovieGeometryMath.overflowsBinary64(asHeld(position, y)) ||
    AutoMovieGeometryMath.overflowsBinary64(asHeld(position, z))
  )
    throw new RangeError("The fluid particle position is unrepresentable.");
  position[offset] = x;
  position[offset + 1] = y;
  position[offset + 2] = z;
}

/**
 * Dimensionless rest-coordinate tolerance ratio (`1e-3`) multiplied by the
 * sea's characteristic crest height `seaScale = crest`, rescaling linearly
 * with length units.
 */
const PLACE_RATIO: number = 1e-3;

/**
 * Dimensionless phase tolerance (`π / 360` rad = 0.5°) for the shortest wave,
 * rescaling the coordinate bound as `PHASE / k_max` linearly with length units.
 */
const PHASE: number = Math.PI / 360;

/**
 * Dimensionless half of the `1e-4` binary32-staged surface error budget
 * (leaving the other half for single-precision mesh export): height error is
 * bounded by `SURFACE_RATIO * seaScale` and unit-normal error by `SURFACE_RATIO`.
 * Rescales linearly in height and invariantly in unit normal under length-unit changes.
 */
const SURFACE_RATIO: number = 5e-5;
