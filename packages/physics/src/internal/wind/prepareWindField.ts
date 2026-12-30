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
  const scaleAt = (y: number): number =>
    speed === 0 || exponent === 0 ? 1 : powBinary64(Math.max(0, y) / height, exponent);
  const peakAtHeight: boolean = speed > 0 && exponent > 0;
  if (count === 0)
    return {
      ...(wind.density === undefined ? {} : { density: wind.density }),
      wind,
      peak: peakAtHeight ? Infinity : speed,
      at: (point) => Vector.scale(mean, scaleAt(point.y)),
      [windSpectrum]: (point) => ({
        mean: Vector.scale(mean, scaleAt(point.y)),
        along: 0,
        harmonics: [],
      }),
    };
  const harmonics = new Float64Array(4 * count);
  const timePhases: Float64Array = new Float64Array(count);
  let peak: number = speed;
  for (let i: number = 0; i < count; ++i) {
    const wave: IGustWave = waves[i]!;
    const k: number = wave.number / length;
    harmonics[4 * i] = wave.amplitude;
    harmonics[4 * i + 1] = k;
    harmonics[4 * i + 2] = speed * k;
    harmonics[4 * i + 3] = wave.phase;
    peak += speed * wave.amplitude;
  }
  const direction: IAutoMovieVector3 = Vector.scale(mean, 1 / speed);
  const dirX: number = direction.x;
  const dirY: number = direction.y;
  const dirZ: number = direction.z;
  let hasCachedT: boolean = false;
  let cachedT: number = 0;
  return {
    ...(wind.density === undefined ? {} : { density: wind.density }),
    wind,
    peak: peakAtHeight ? Infinity : peak,
    at: (point, t) => {
      // Finish borrowed reads before touching the shared phase workspace.
      const { x, y, z } = point;
      const scale: number = scaleAt(y);
      const along: number = dirX * x + dirY * y + dirZ * z;
      if (!hasCachedT || !Object.is(t, cachedT)) {
        hasCachedT = true;
        cachedT = t;
        for (let i: number = 0; i < count; ++i)
          timePhases[i] = harmonics[4 * i + 3]! - harmonics[4 * i + 2]! * t;
      }
      let gust: number = 1;
      for (let i: number = 0; i < count; ++i)
        gust +=
          harmonics[4 * i]! *
          AutoMovieGeometryMath.cos(harmonics[4 * i + 1]! * along + timePhases[i]!);
      return { x: mean.x * scale * gust, y: mean.y * scale * gust, z: mean.z * scale * gust };
    },
    [windSpectrum]: (point) => ({
      along: dirX * point.x + dirY * point.y + dirZ * point.z,
      mean: Vector.scale(mean, scaleAt(point.y)),
      harmonics,
    }),
  };
}
