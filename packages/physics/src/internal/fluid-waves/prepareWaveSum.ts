import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import type { IFluidWave } from "./IFluidWave";
import type { IFluidWavesHorizontal } from "./IFluidWavesHorizontal";
import type { IFluidWavesPlanPoint } from "./IFluidWavesPlanPoint";
import { checkedWavePhase } from "./checkedWavePhase";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

/**
 * Bind admitted waves into the Eulerian, Lagrangian and ground readers.
 *
 * The inverse finds a rest coordinate within `PLACE_RATIO * seaScale` and the
 * phase of the highest wavenumber within `PHASE` radians, scaled by the
 * Jacobian's lower eigenvalue bound `1 - steepness`. All tolerances scale
 * linearly with the sea's length scale `seaScale`.
 */
export function prepareWaveSum(
  level: number,
  crest: number,
  steepness: number,
  maximumWavenumber: number,
  waves: readonly IFluidWave[],
  suppliedReach?: number,
  minimumMargin?: number,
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
  const xxArr = new Float64Array(count);
  const xzArr = new Float64Array(count);
  const zzArr = new Float64Array(count);
  const displacedList: number[] = [];
  let reach = suppliedReach ?? 0;
  let slope = 0;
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
    xxArr[i] = wave.xx;
    xzArr[i] = wave.xz;
    zzArr[i] = wave.zz;
    const dx = shiftXArr[i]!;
    const dz = shiftZArr[i]!;
    if (dx !== 0 || dz !== 0) displacedList.push(i);
    if (suppliedReach === undefined) reach += AutoMovieGeometryMath.hypot(dx, dz);
    slope += AutoMovieGeometryMath.hypot(slopeXArr[i]!, slopeZArr[i]!);
  }
  const displacedArr = Int32Array.from(displacedList);
  const displacedCount: number = displacedArr.length;
  // Tessendorf, eqs. 29–30. A rest-position error d changes each phase
  // by at most |k| d, which can move the normal even for sub-millimetre d.
  // Scale position and height tolerances with the sea's vertical crest height
  // (`crest`, always > 0 for admitted waves) so all tolerances rescale linearly
  // with length units without being inflated by flat ultra-long wavelengths.
  const least: number = minimumMargin ?? Math.max(0, 1 - steepness);
  const seaScale: number = crest > 0
    ? crest
    : maximumWavenumber > 0
      ? 1 / maximumWavenumber
      : 1;
  const tolerance: number = least *
    Math.min(PLACE_RATIO * seaScale, PHASE / maximumWavenumber);
  // A rest-coordinate error d moves height by at most slope*d. The unit
  // normal changes by at most k*(slope + steepness)*d / least, from the
  // changes to the vertical gradient and the horizontal Jacobian.
  const target: number = Math.min(
    tolerance,
    (least * (SURFACE_RATIO * seaScale)) / slope,
    (least * least * SURFACE_RATIO) / (slope + steepness) / maximumWavenumber,
  );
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

  function horizontal(
    offset: IFluidWavesPlanPoint,
    phases: Float64Array,
  ): IFluidWavesHorizontal {
    let x: number = 0;
    let z: number = 0;
    let xx: number = 1;
    let xz: number = 0;
    let zz: number = 1;
    const ox: number = offset.x;
    const oz: number = offset.z;
    for (let d: number = 0; d < displacedCount; ++d) {
      const i: number = displacedArr[d]!;
      const angle: number = phases[i]! + kxArr[i]! * ox + kzArr[i]! * oz;
      writeSineCosine(angle, trig, 0);
      const sine: number = trig[0]!;
      const cosine: number = trig[1]!;
      sineAt[i] = sine;
      cosineAt[i] = cosine;
      x += shiftXArr[i]! * sine;
      z += shiftZArr[i]! * sine;
      xx -= xxArr[i]! * cosine;
      xz -= xzArr[i]! * cosine;
      zz -= zzArr[i]! * cosine;
    }
    return { x: ox - x, z: oz - z, xx, xz, zz };
  }

  // Boyd and Vandenberghe, Convex Optimization (2004), §10.3. The
  // horizontal Jacobian is symmetric with eigenvalues >= 1 - steepness.
  // Return only when the computed residual meets that inverse bound.
  let invXX: number = 1;
  let invXZ: number = 0;
  let invZZ: number = 1;
  function invert(phases: Float64Array): IFluidWavesPlanPoint {
    let offset: IFluidWavesPlanPoint = { x: 0, z: 0 };
    if (displacedCount === 0) {
      invXX = 1;
      invXZ = 0;
      invZZ = 1;
      return offset;
    }
    let state: IFluidWavesHorizontal = horizontal(offset, phases);
    let residual: number = AutoMovieGeometryMath.hypot(state.x, state.z);
    // The Newton iterates can overflow, and an overflowed residual ends the search.
    search: for (let iter: number = 0; iter < MAX_NEWTON && residual < Infinity; ++iter) {
      if (residual <= target) {
        invXX = state.xx;
        invXZ = state.xz;
        invZZ = state.zz;
        return offset;
      }
      const determinant: number = state.xx * state.zz - state.xz * state.xz;
      if (determinant > 0) {
        const stepX: number =
          (state.zz * state.x - state.xz * state.z) / determinant;
        const stepZ: number =
          (state.xx * state.z - state.xz * state.x) / determinant;
        // A near-singular Jacobian overflows the Newton step.
        if (Math.abs(stepX) < Infinity && Math.abs(stepZ) < Infinity) {
          for (
            let backtrack: number = 0, scale: number = 1;
            backtrack < MAX_BACKTRACK && scale > 0;
            ++backtrack, scale *= 0.5
          ) {
            const next: IFluidWavesPlanPoint = {
              x: offset.x - scale * stepX,
              z: offset.z - scale * stepZ,
            };
            if (next.x === offset.x && next.z === offset.z) break;
            const candidate: IFluidWavesHorizontal = horizontal(next, phases);
            const error: number = AutoMovieGeometryMath.hypot(
              candidate.x,
              candidate.z,
            );
            if (error <= target || error < (1 - scale / 4) * residual) {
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
    timePhases: Float64Array,
    withVelocity: boolean = true,
    withHeight: boolean = true,
  ): AutoMoviePhysicsFluidWaves.ISample {
    if (displacedCount === 0)
      return sampleFlat(x, z, timePhases, withVelocity, withHeight);
    const phases: Float64Array = phasesOver(x, z, timePhases);
    const offset: IFluidWavesPlanPoint = invert(phases);
    let height: number = level;
    let hx: number = 0;
    let hz: number = 0;
    // Flat waves (shiftX === 0 && shiftZ === 0) have zero horizontal Jacobian terms
    // (xxArr = xzArr = zzArr = 0), so invXX/invXZ/invZZ from the last accepted horizontal
    // evaluation inside invert are bit-identical for both all-displaced and mixed seas.
    const xx: number = invXX;
    const xz: number = invXZ;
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
    // Scale the cross product before multiplying by the horizontal
    // Jacobian. Finite slopes can otherwise overflow the unnormalized normal.
    const scale: number = Math.max(1, Math.abs(hx), Math.abs(hz));
    const scaledHx: number = hx / scale;
    const scaledHz: number = hz / scale;
    const nx: number = xz * scaledHz - zz * scaledHx;
    const ny: number = (xx * zz - xz * xz) / scale;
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
    at: (x, z, t) => sample(x, z, fillPhasesAt(t, timePhasesAt)),
    frame: (t) => {
      const phases = phasesAt(t);
      return (x, z) => sample(x, z, phases);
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
          restSine[place * count + i] = trig[0]!;
          restCosine[place * count + i] = trig[1]!;
        }
      return (t) => {
        const timeSine = new Float64Array(count);
        const timeCosine = new Float64Array(count);
        for (let i: number = 0; i < count; ++i) {
          const angle: number = checkedWavePhase(freqArr[i]! * t);
          writeSineCosine(angle, trig, 0);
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
              xx -= xxArr[i]! * cosine;
              xz -= xzArr[i]! * cosine;
              zz -= zzArr[i]! * cosine;
            }
            const scale: number = Math.max(1, Math.abs(hx), Math.abs(hz));
            const scaledHx: number = hx / scale;
            const scaledHz: number = hz / scale;
            const nx: number = xz * scaledHz - zz * scaledHx;
            const ny: number = (xx * zz - xz * xz) / scale;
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
            for (let i: number = 0; i < count; ++i)
              height += ampArr[i]! * AutoMovieGeometryMath.cos(
                checkedWavePhase(kxArr[i]! * x + kzArr[i]! * z + phases[i]!),
              );
            return height;
          }
          const angles: Float64Array = phasesOver(x, z, phases);
          const offset: IFluidWavesPlanPoint = invert(angles);
          let height: number = level;
          for (let i: number = 0; i < count; ++i) {
            const cosine: number = shiftXArr[i] === 0 && shiftZArr[i] === 0
              ? AutoMovieGeometryMath.cos(checkedWavePhase(angles[i]! + kxArr[i]! * offset.x + kzArr[i]! * offset.z))
              : cosineAt[i]!;
            height += ampArr[i]! * cosine;
          }
          return height;
        },
        normal: (x, z) => sample(x, z, phases, false, false).normal,
        sample: (x, z) => {
          const { height, normal } = sample(x, z, phases, false, true);
          return { height, normal };
        },
      };
    },
  };
}

/** Shared placeholder velocity never returned to ground() callers. */
const ZERO_VELOCITY: AutoMoviePhysicsFluidWaves.ISample["velocity"] = Object.freeze({ x: 0, y: 0, z: 0 });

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
