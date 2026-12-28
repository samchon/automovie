import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import type { IGustWave } from "./IGustWave";
import type { IPreparedWindField } from "./IPreparedWindField";
import { drawGusts } from "./drawGusts";
import { windSpectrum } from "./windSpectrum";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Bind shear and seeded gusts before sampling the wind.
 *
 * Shear follows NREL/TP-5000-60429, Eq. 4-2. The gusts of {@link drawGusts} move
 * with the mean, by Taylor advection. Wave parameters are packed into flat typed
 * arrays and time-shifted phases are reused across samples at the same second.
 *
 * @param wind A wind that `readWind` has read.
 */
export function prepareWindField(wind: IAutoMovieWind): IPreparedWindField {
  const mean: IAutoMovieVector3 = { ...wind.mean };
  const speed: number = Vector.length(mean);
  const { height, exponent } = wind.shear ?? { height: 1, exponent: 0 };
  const { gusts } = wind;
  const length: number = gusts?.length ?? 1;
  const waves: readonly IGustWave[] =
    speed > 0 && gusts !== undefined && gusts.intensity > 0
      ? drawGusts(gusts)
      : [];
  const count: number = waves.length;
  const amplitudes: Float64Array = new Float64Array(count);
  const wavenumbers: Float64Array = new Float64Array(count);
  const rates: Float64Array = new Float64Array(count);
  const phases: Float64Array = new Float64Array(count);
  const timePhases: Float64Array = new Float64Array(count);
  let peak: number = speed;
  for (let i: number = 0; i < count; ++i) {
    const wave: IGustWave = waves[i]!;
    const k: number = wave.number / length;
    amplitudes[i] = wave.amplitude;
    wavenumbers[i] = k;
    rates[i] = speed * k;
    phases[i] = wave.phase;
    peak += speed * wave.amplitude;
  }
  const direction: IAutoMovieVector3 =
    speed > 0 ? Vector.scale(mean, 1 / speed) : { x: 0, y: 0, z: 0 };
  const dirX: number = direction.x;
  const dirY: number = direction.y;
  const dirZ: number = direction.z;
  let hasCachedT: boolean = false;
  let cachedT: number = 0;
  const meanAt = (y: number): IAutoMovieVector3 =>
    exponent === 0
      ? { x: mean.x, y: mean.y, z: mean.z }
      : Vector.scale(mean, powBinary64(Math.max(0, y) / height, exponent));
  return {
    ...(wind.density === undefined ? {} : { density: wind.density }),
    wind,
    peak: speed > 0 && exponent > 0 ? Infinity : peak,
    at: (point, t) => {
      const local: IAutoMovieVector3 = meanAt(point.y);
      if (count === 0) return local;
      if (!hasCachedT || t !== cachedT) {
        hasCachedT = true;
        cachedT = t;
        for (let i: number = 0; i < count; ++i)
          timePhases[i] = phases[i]! - rates[i]! * t;
      }
      const along: number = dirX * point.x + dirY * point.y + dirZ * point.z;
      let gust: number = 1;
      for (let i: number = 0; i < count; ++i)
        gust +=
          amplitudes[i]! *
          AutoMovieGeometryMath.cos(wavenumbers[i]! * along + timePhases[i]!);
      return { x: local.x * gust, y: local.y * gust, z: local.z * gust };
    },
    [windSpectrum]: (point) => {
      const along: number = dirX * point.x + dirY * point.y + dirZ * point.z;
      const harmonics: { readonly amplitude: number; readonly rate: number; readonly phase: number }[] =
        new Array(count);
      for (let i: number = 0; i < count; ++i)
        harmonics[i] = {
          amplitude: amplitudes[i]!,
          rate: rates[i]!,
          phase: wavenumbers[i]! * along + phases[i]!,
        };
      return { mean: meanAt(point.y), harmonics };
    },
  };
}
