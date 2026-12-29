import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometrySpectralField,
  type IAutoMovieGeometryKernelError,
} from "@automovie/geometry";
import type {
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { describeKernelRefusal } from "../validation-shared/describeKernelRefusal";
import type { IExactSteepness } from "./IExactSteepness";
import type { IFluidWave } from "./IFluidWave";
import { createExactSteepness } from "./exactSteepnessPrefix";
import { prepareWaveSum } from "./prepareWaveSum";
import { refuseFluidWaves } from "./refuseFluidWaves";
import { upperHypot2 } from "./upperHypot2";

/**
 * Greatest sum of the steepnesses of a drawn sea, a ratio without a unit. The
 * surface folds from one on. At a half the horizontal map shrinks nowhere to
 * less than a half, so its inverse stays well conditioned.
 */
const STEEPEST: number = 1 / 2;

/**
 * Admit Gerstner waves, or lower a wind sea to them first, and bind the
 * readers.
 *
 * A wind sea draws a Phillips-spectrum band and scales its slopes by the
 * choppiness, or by the greatest one it can have and a warning. Authored waves
 * are refused on the first nonpositive amplitude or wavelength, zero direction,
 * steepness sum at or above one, overflowing bound or unrepresentable
 * horizontal shift.
 */
export function prepareFluidWaves(
  sea: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  gravity: number,
):
  | IAutoMovieResult.ISuccess<
      AutoMoviePhysicsFluidWaves.IPrepared,
      IAutoMovieGeometryKernelError<AutoMoviePhysicsFluidWaves.RefusalKind>
    >
  | IKernelRefusal<AutoMoviePhysicsFluidWaves.RefusalKind> {
  if (gravity <= 0)
    return refuseFluidWaves(
      "waves",
      "gravity",
      gravity,
      "Give a positive gravity in metres per second squared, since waves run by their weight.",
    );
  if (sea.type === "sea") {
    const windSpeed: number = AutoMovieGeometryMath.hypot(
      sea.wind.x,
      sea.wind.z,
    );
    const { count, choppiness } = sea;
    // The norm of extreme wind components can overflow.
    if (windSpeed === 0 || AutoMovieGeometryMath.overflowsBinary64(windSpeed))
      return refuseFluidWaves(
        "spectrum",
        "wind",
        windSpeed,
        "Give a nonzero horizontal wind in metres per second.",
      );
    if (sea.shortest <= 0)
      return refuseFluidWaves(
        "spectrum",
        "shortest",
        sea.shortest,
        "Give a positive wavelength in metres.",
      );
    if (!Number.isSafeInteger(count) || count < 1 || count > 0xffffffff)
      return refuseFluidWaves(
        "spectrum",
        "count",
        count,
        "Give a positive integer wave count.",
        {
          type: "range",
          minimum: 1,
          maximum: 0xffffffff,
          unit: "waves",
        },
      );
    if (choppiness < 0 || choppiness > 1)
      return refuseFluidWaves(
        "steepness",
        "choppiness",
        choppiness,
        "Give a choppiness from zero to one.",
        { type: "range", minimum: 0, maximum: 1, unit: "ratio" },
      );
    const inverseScale: number = gravity / windSpeed / windSpeed;
    const highest: number = (2 * Math.PI) / sea.shortest;
    // The Phillips exponential rounds to zero below this band.
    const lowest: number = inverseScale / Math.sqrt(746);
    // The band underflows below or overflows its ratio for extreme winds.
    if (
      lowest <= 0 ||
      highest <= lowest ||
      AutoMovieGeometryMath.overflowsBinary64(highest / lowest)
    )
      return refuseFluidWaves("spectrum", "shortest", sea.shortest,
        "Give a representable band containing wind-wave energy.");
    const dx: number = sea.wind.x / windSpeed;
    const dz: number = sea.wind.z / windSpeed;
    const waves: IAutoMovieFluidWavesGerstner.IWave[] = [];
    let totalSlope: number = 0;
    for (const mode of AutoMovieGeometrySpectralField.drawSpatial({
      lowest, highest, count, seed: sea.seed, spread: 90,
      direction: { x: dx, y: 0, z: dz },
      // Convert the omega^-5 tail to k using omega^2 = g k.
      density: (k: number): number => {
        const ratio: number = inverseScale / k;
        return 0.00405 * AutoMovieGeometryMath.exp(-(ratio * ratio)) / k / k / k;
      },
    })) {
      const k: number = AutoMovieGeometryMath.hypot(
        mode.vector.x,
        mode.vector.z,
      );
      // Uniform bearings in the forward half-plane have mean cos^2 = 1/2.
      const alignment: number = Math.abs(
        dx * (mode.vector.x / k) + dz * (mode.vector.z / k),
      );
      const amplitude: number = mode.amplitude * Math.SQRT2 * alignment;
      if (amplitude === 0) continue;
      const slope: number = amplitude * k;
      totalSlope += slope;
      waves.push({
        direction: mode.vector,
        amplitude,
        steepness: slope,
        length: (2 * Math.PI) / k,
        phase: (mode.phase * 180) / Math.PI,
      });
    }
    // The summed slope can overflow for an extreme wind sea.
    if (
      waves.length === 0 ||
      AutoMovieGeometryMath.overflowsBinary64(totalSlope)
    )
      return refuseFluidWaves("spectrum", "wind", windSpeed, "Give a wind sea with representable energy and slopes.");
    const greatest: number = STEEPEST / totalSlope;
    const applied = Math.min(choppiness, greatest);
    for (const wave of waves) wave.steepness *= applied;
    const drawn: ReturnType<typeof prepareFluidWaves> =
      prepareFluidWaves({ type: "gerstner", level: sea.level, waves }, gravity);
    return !drawn.success || choppiness <= greatest
      ? drawn
      : {
          ...drawn,
          warnings: [{
            ...describeKernelRefusal(refuseFluidWaves(
              "steepness",
              "choppiness",
              choppiness,
              "State a choppiness in the range, a weaker wind or a longer shortest wave.",
              { type: "range", minimum: 0, maximum: greatest, unit: "ratio" },
            )),
            severity: "warning",
            reason: `The crests of this sea could fold over at a choppiness of ${choppiness}, so it has one of ${greatest}.`,
          }],
        };
  }
  if (sea.waves.length === 0)
    return refuseFluidWaves("waves", "waves", 0, "Give at least one authored wave.");
  const root: number = Math.sqrt(gravity);
  const waves: IFluidWave[] = [];
  let crest: number = 0;
  let heightBound: number = Math.abs(sea.level);
  let steepness: number = 0;
  let steepnessLower: number = 0;
  let steepnessUpper: number = 0;
  let packedUpper: number = 0;
  let exactSteepness: IExactSteepness | null = null;
  let maximumWavenumber: number = 0;
  let reachBound: number = 0;
  let slopeBound: number = 0;
  let riseRateBound: number = 0;
  let travelRateBound: number = 0;
  for (const [i, wave] of sea.waves.entries()) {
    const axis: string = `waves[${i}]`;
    if (wave.amplitude <= 0)
      return refuseFluidWaves(
        "waves",
        `${axis}.amplitude`,
        wave.amplitude,
        "Give a positive amplitude in metres.",
      );
    const k: number = (2 * Math.PI) / wave.length;
    // A subnormal wavelength overflows the wavenumber, and an unbounded one leaves none.
    if (k <= 0 || AutoMovieGeometryMath.overflowsBinary64(k))
      return refuseFluidWaves(
        "waves",
        `${axis}.length`,
        wave.length,
        "Give a positive wavelength with a finite positive wavenumber.",
      );
    const directionScale: number = Math.max(
      Math.abs(wave.direction.x),
      Math.abs(wave.direction.z),
    );
    if (directionScale === 0)
      return refuseFluidWaves(
        "waves",
        `${axis}.direction`,
        directionScale,
        "Give a nonzero horizontal direction.",
      );
    const phase: number = wave.phase ?? 0;
    const s: number = wave.steepness;
    if (!(s >= 0) || s >= 1)
      return refuseFluidWaves(
        "steepness",
        `${axis}.steepness`,
        s,
        "Use nonnegative steepnesses whose sum is below one.",
      );
    if (exactSteepness !== null) {
      exactSteepness.add(s);
      if (exactSteepness.reachesOne())
        return refuseFluidWaves(
          "steepness",
          `${axis}.steepness`,
          s,
          "Use nonnegative steepnesses whose sum is below one.",
        );
    } else if (s > 0) {
      // Fast outward binary64 interval filter: exact dyadic replay runs only when
      // the outward upper bound reaches 1 while the lower bound stays below 1.
      const rawUpper: number = steepnessUpper + s;
      const nextUpper: number =
        rawUpper >= 1 ? 1 : AutoMovieGeometryMath.adjacentFloat64(rawUpper, true);
      const rawLower: number = steepnessLower + s;
      const nextLower: number =
        rawLower <= 0 ? 0 : AutoMovieGeometryMath.adjacentFloat64(rawLower, false);
      if (nextUpper < 1) {
        steepnessUpper = nextUpper;
        steepnessLower = nextLower;
      } else if (nextLower >= 1) {
        return refuseFluidWaves(
          "steepness",
          `${axis}.steepness`,
          s,
          "Use nonnegative steepnesses whose sum is below one.",
        );
      } else {
        exactSteepness = createExactSteepness();
        for (let j: number = 0; j <= i; ++j)
          exactSteepness.add(sea.waves[j]!.steepness);
        if (exactSteepness.reachesOne())
          return refuseFluidWaves(
            "steepness",
            `${axis}.steepness`,
            s,
            "Use nonnegative steepnesses whose sum is below one.",
          );
        steepnessUpper = nextUpper;
        steepnessLower = nextLower;
      }
    }
    const frequency: number = root * Math.sqrt(k);
    const reach: number = s / k;
    const x: number = wave.direction.x / directionScale;
    const z: number = wave.direction.z / directionScale;
    const directionLength: number = AutoMovieGeometryMath.hypot(x, z);
    const dx: number = x / directionLength;
    const dz: number = z / directionLength;
    const slope: number = wave.amplitude * k;
    const riseRate: number = wave.amplitude * frequency;
    const travelRate: number = reach * frequency;
    crest += wave.amplitude;
    heightBound += wave.amplitude;
    steepness += s;
    maximumWavenumber = Math.max(maximumWavenumber, k);
    // Differentiate the Gerstner sum in space and time, then use the triangle
    // inequality with |sin| and |cos| bounded by one (Tessendorf, eqs. 29–30).
    reachBound += reach;
    slopeBound += slope;
    riseRateBound += riseRate;
    travelRateBound += travelRate;
    // The summed bounds can overflow for extreme authored waves.
    if (
      AutoMovieGeometryMath.overflowsBinary64(heightBound) ||
      AutoMovieGeometryMath.overflowsBinary64(reachBound) ||
      AutoMovieGeometryMath.overflowsBinary64(slopeBound) ||
      AutoMovieGeometryMath.overflowsBinary64(riseRateBound) ||
      AutoMovieGeometryMath.overflowsBinary64(travelRateBound)
    )
      return refuseFluidWaves(
        "waves",
        axis,
        i,
        "Reduce the combined bound on height, displacement, slope or velocity.",
      );
    const shiftX: number = reach * dx;
    const shiftZ: number = reach * dz;
    if (s > 0 && shiftX === 0 && shiftZ === 0)
      return refuseFluidWaves(
        "waves",
        axis,
        i,
        "Use zero steepness or give the wave a representable horizontal displacement.",
      );
    const kx: number = k * dx;
    const kz: number = k * dz;
    if ((shiftX !== 0 || shiftZ !== 0) && packedUpper < 1) {
      const shiftNormHi: number = upperHypot2(shiftX, shiftZ);
      const kNormHi: number = upperHypot2(kx, kz);
      const termHi: number = upperProduct(shiftNormHi, kNormHi);
      const rawPacked: number = upperSum(packedUpper, termHi);
      packedUpper = rawPacked >= 1 ? 1 : rawPacked;
    }
    waves.push({
      amplitude: wave.amplitude,
      kx,
      kz,
      phase: ((phase % 360) * Math.PI) / 180,
      frequency,
      shiftX,
      shiftZ,
      slopeX: slope * dx,
      slopeZ: slope * dz,
      riseRate,
      travelX: travelRate * dx,
      travelZ: travelRate * dz,
      xx: s * dx * dx,
      xz: s * dx * dz,
      zz: s * dz * dz,
    });
  }
  // Conservative positive authored deficit `m_auth <= 1 - exactSum` (always > 0 for admitted waves).
  const authoredMargin: number =
    exactSteepness !== null
      ? exactSteepness.deficitDown()
      : steepnessUpper === 0
        ? 1
        : lowerSum(1, -steepnessUpper);
  // Separate certified packed contraction margin `m_pack <= 1 - Σ ||h_i|| ||k_i||` from authored
  // admission: if the fast outward sum stays below 1, use its downward deficit; otherwise verify
  // per-wave `(hx^2 + hz^2)(kx^2 + kz^2) <= s^2` via exact quartic sign so the authored deficit
  // transfers rigorously (passing aligned k=1 while leaving non-contractive k=3 unresolved for
  // Eulerian inversion without rejecting valid authored admission or forward particle reads).
  let minimumMargin: number;
  if (packedUpper < 1) {
    minimumMargin = packedUpper === 0 ? 1 : lowerSum(1, -packedUpper);
  } else {
    let everyPackedWithinAuthored: boolean = true;
    for (let i: number = 0; i < waves.length; ++i) {
      const w: IFluidWave = waves[i]!;
      if (w.shiftX === 0 && w.shiftZ === 0) continue;
      const s: number = sea.waves[i]!.steepness;
      const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
        [w.shiftX, w.shiftX, w.kx, w.kx],
        [w.shiftX, w.shiftX, w.kz, w.kz],
        [w.shiftZ, w.shiftZ, w.kx, w.kx],
        [w.shiftZ, w.shiftZ, w.kz, w.kz],
        [-s, s],
      ]);
      if (sign === undefined || sign > 0) {
        everyPackedWithinAuthored = false;
        break;
      }
    }
    minimumMargin = everyPackedWithinAuthored ? authoredMargin : 0;
  }
  return {
    success: true,
    value: prepareWaveSum(
      sea.level,
      crest,
      Math.min(steepness, 1),
      maximumWavenumber,
      waves,
      reachBound,
      minimumMargin,
    ),
  };
}
