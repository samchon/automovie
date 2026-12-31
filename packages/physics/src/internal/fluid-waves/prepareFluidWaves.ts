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
import type { IPackedWaveTable } from "./IPackedWaveTable";
import { createExactSteepness } from "./createExactSteepness";
import { prepareWaveSum } from "./prepareWaveSum";
import { refuseFluidWaves } from "./refuseFluidWaves";
import { upperHypot2 } from "./upperHypot2";

/**
 * Greatest sum of the steepnesses of a drawn sea, a ratio without a unit. The
 * surface folds from one on. At a half the horizontal map shrinks nowhere to
 * less than a half, so its inverse stays well conditioned.
 */
const STEEPEST: number = 1 / 2;

/** Stride of compact active wind-mode records: `[dirX, dirZ, amp, slope, length, phaseDeg]`. */
const MODE_STRIDE: number = 6;

/**
 * Admit Gerstner waves, or lower a wind sea directly into packed tables through
 * the same admission pass, and bind the readers.
 *
 * A wind sea draws a Phillips-spectrum band and scales its slopes by the
 * choppiness, or by the greatest one it can have and a warning. Authored waves
 * are refused on the first nonpositive amplitude or wavelength, zero direction,
 * steepness sum at or above one, overflowing bound or unrepresentable
 * horizontal shift.
 *
 * @param precise Request tighter Eulerian bounds for measuring forces between samples.
 */
export function prepareFluidWaves(
  sea: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  gravity: number,
  precise: boolean = false,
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
      return refuseFluidWaves(
        "spectrum",
        "shortest",
        sea.shortest,
        "Give a representable band containing wind-wave energy.",
      );
    const dx: number = sea.wind.x / windSpeed;
    const dz: number = sea.wind.z / windSpeed;
    // Store active drawn modes directly in one compact typed buffer (zero IWave objects).
    let modes: Float64Array | null = null;
    let activeCount: number = 0;
    let totalSlope: number = 0;
    for (const mode of AutoMovieGeometrySpectralField.drawSpatial({
      lowest,
      highest,
      count,
      seed: sea.seed,
      spread: 90,
      direction: { x: dx, y: 0, z: dz },
      // Convert the omega^-5 tail to k using omega^2 = g k.
      density: (k: number): number => {
        const ratio: number = inverseScale / k;
        return (
          (0.00405 * AutoMovieGeometryMath.exp(-(ratio * ratio))) / k / k / k
        );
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
      modes ??= new Float64Array(count * MODE_STRIDE);
      const base: number = activeCount * MODE_STRIDE;
      modes[base] = mode.vector.x;
      modes[base + 1] = mode.vector.z;
      modes[base + 2] = amplitude;
      modes[base + 3] = slope;
      // Preserve exact rounded length and degree phase for bit-identical admission.
      modes[base + 4] = (2 * Math.PI) / k;
      modes[base + 5] = (mode.phase * 180) / Math.PI;
      ++activeCount;
    }
    // The summed slope can overflow for an extreme wind sea.
    if (
      activeCount === 0 ||
      AutoMovieGeometryMath.overflowsBinary64(totalSlope)
    )
      return refuseFluidWaves(
        "spectrum",
        "wind",
        windSpeed,
        "Give a wind sea with representable energy and slopes.",
      );
    const greatest: number = STEEPEST / totalSlope;
    const applied: number = Math.min(choppiness, greatest);
    const drawn = admitWaves(
      sea.level,
      gravity,
      activeCount,
      null,
      modes,
      applied,
      precise,
    );
    return !drawn.success || choppiness <= greatest
      ? drawn
      : {
          ...drawn,
          warnings: [
            {
              ...describeKernelRefusal(
                refuseFluidWaves(
                  "steepness",
                  "choppiness",
                  choppiness,
                  "State a choppiness in the range, a weaker wind or a longer shortest wave.",
                  {
                    type: "range",
                    minimum: 0,
                    maximum: greatest,
                    unit: "ratio",
                  },
                ),
              ),
              severity: "warning",
              reason: `The crests of this sea could fold over at a choppiness of ${choppiness}, so it has one of ${greatest}.`,
            },
          ],
        };
  }
  if (sea.waves.length === 0)
    return refuseFluidWaves(
      "waves",
      "waves",
      0,
      "Give at least one authored wave.",
    );
  return admitWaves(
    sea.level,
    gravity,
    sea.waves.length,
    sea.waves,
    null,
    1,
    precise,
  );
}

/**
 * Shared single-pass wave admission for both authored Gerstner declarations and
 * compact wind-mode records, packing validated rows directly into typed arrays.
 */
function admitWaves(
  level: number,
  gravity: number,
  count: number,
  authored: readonly IAutoMovieFluidWavesGerstner.IWave[] | null,
  modes: Float64Array | null,
  applied: number,
  precise: boolean,
):
  | IAutoMovieResult.ISuccess<
      AutoMoviePhysicsFluidWaves.IPrepared,
      IAutoMovieGeometryKernelError<AutoMoviePhysicsFluidWaves.RefusalKind>
    >
  | IKernelRefusal<AutoMoviePhysicsFluidWaves.RefusalKind> {
  const root: number = Math.sqrt(gravity);
  let ampArr: Float64Array | null = null;
  let kxArr: Float64Array | null = null;
  let kzArr: Float64Array | null = null;
  let phaseArr: Float64Array | null = null;
  let freqArr: Float64Array | null = null;
  let shiftXArr: Float64Array | null = null;
  let shiftZArr: Float64Array | null = null;
  let slopeXArr: Float64Array | null = null;
  let slopeZArr: Float64Array | null = null;
  let riseRateArr: Float64Array | null = null;
  let travelXArr: Float64Array | null = null;
  let travelZArr: Float64Array | null = null;
  let crest: number = 0;
  let heightBound: number = Math.abs(level);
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
  for (let i: number = 0; i < count; ++i) {
    const axis: string = `waves[${i}]`;
    let amplitude: number;
    let length: number;
    let dirX: number;
    let dirZ: number;
    let phase: number;
    let s: number;
    if (authored !== null) {
      const wave: IAutoMovieFluidWavesGerstner.IWave = authored[i]!;
      amplitude = wave.amplitude;
      length = wave.length;
      dirX = wave.direction.x;
      dirZ = wave.direction.z;
      phase = wave.phase ?? 0;
      s = wave.steepness;
    } else {
      const base: number = i * MODE_STRIDE;
      dirX = modes![base]!;
      dirZ = modes![base + 1]!;
      amplitude = modes![base + 2]!;
      s = modes![base + 3]! * applied;
      length = modes![base + 4]!;
      phase = modes![base + 5]!;
    }
    if (amplitude <= 0)
      return refuseFluidWaves(
        "waves",
        `${axis}.amplitude`,
        amplitude,
        "Give a positive amplitude in metres.",
      );
    const k: number = (2 * Math.PI) / length;
    // A subnormal wavelength overflows the wavenumber, and an unbounded one leaves none.
    if (k <= 0 || AutoMovieGeometryMath.overflowsBinary64(k))
      return refuseFluidWaves(
        "waves",
        `${axis}.length`,
        length,
        "Give a positive wavelength with a finite positive wavenumber.",
      );
    const directionScale: number = Math.max(Math.abs(dirX), Math.abs(dirZ));
    if (directionScale === 0)
      return refuseFluidWaves(
        "waves",
        `${axis}.direction`,
        directionScale,
        "Give a nonzero horizontal direction.",
      );
    if (s < 0 || s >= 1)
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
        rawUpper >= 1
          ? 1
          : AutoMovieGeometryMath.adjacentFloat64(rawUpper, true);
      const rawLower: number = steepnessLower + s;
      const nextLower: number =
        rawLower <= 0
          ? 0
          : AutoMovieGeometryMath.adjacentFloat64(rawLower, false);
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
        for (let j: number = 0; j < i; ++j)
          exactSteepness.add(
            authored !== null
              ? authored[j]!.steepness
              : modes![j * MODE_STRIDE + 3]! * applied,
          );
        exactSteepness.add(s);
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
    const x: number = dirX / directionScale;
    const z: number = dirZ / directionScale;
    const directionLength: number = AutoMovieGeometryMath.hypot(x, z);
    const dx: number = x / directionLength;
    const dz: number = z / directionLength;
    const slope: number = amplitude * k;
    const riseRate: number = amplitude * frequency;
    const travelRate: number = reach * frequency;
    crest += amplitude;
    heightBound += amplitude;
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
    if (ampArr === null) {
      ampArr = new Float64Array(count);
      kxArr = new Float64Array(count);
      kzArr = new Float64Array(count);
      phaseArr = new Float64Array(count);
      freqArr = new Float64Array(count);
      shiftXArr = new Float64Array(count);
      shiftZArr = new Float64Array(count);
      slopeXArr = new Float64Array(count);
      slopeZArr = new Float64Array(count);
      riseRateArr = new Float64Array(count);
      travelXArr = new Float64Array(count);
      travelZArr = new Float64Array(count);
    }
    ampArr[i] = amplitude;
    kxArr![i] = kx;
    kzArr![i] = kz;
    phaseArr![i] = ((phase % 360) * Math.PI) / 180;
    freqArr![i] = frequency;
    shiftXArr![i] = shiftX;
    shiftZArr![i] = shiftZ;
    slopeXArr![i] = slope * dx;
    slopeZArr![i] = slope * dz;
    riseRateArr![i] = riseRate;
    travelXArr![i] = travelRate * dx;
    travelZArr![i] = travelRate * dz;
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
    for (let i: number = 0; i < count; ++i) {
      const hx: number = shiftXArr![i]!;
      const hz: number = shiftZArr![i]!;
      if (hx === 0 && hz === 0) continue;
      const kx: number = kxArr![i]!;
      const kz: number = kzArr![i]!;
      const s: number =
        authored !== null
          ? authored[i]!.steepness
          : modes![i * MODE_STRIDE + 3]! * applied;
      const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
        [hx, hx, kx, kx],
        [hx, hx, kz, kz],
        [hz, hz, kx, kx],
        [hz, hz, kz, kz],
        [-s, s],
      ]);
      if (sign === undefined || sign > 0) {
        everyPackedWithinAuthored = false;
        break;
      }
    }
    minimumMargin = everyPackedWithinAuthored ? authoredMargin : 0;
  }
  const packed: IPackedWaveTable = {
    count,
    ampArr: ampArr!,
    kxArr: kxArr!,
    kzArr: kzArr!,
    phaseArr: phaseArr!,
    freqArr: freqArr!,
    shiftXArr: shiftXArr!,
    shiftZArr: shiftZArr!,
    slopeXArr: slopeXArr!,
    slopeZArr: slopeZArr!,
    riseRateArr: riseRateArr!,
    travelXArr: travelXArr!,
    travelZArr: travelZArr!,
  };
  return {
    success: true,
    value: prepareWaveSum(
      level,
      crest,
      Math.min(steepness, 1),
      maximumWavenumber,
      packed,
      reachBound,
      minimumMargin,
      precise,
    ),
  };
}
