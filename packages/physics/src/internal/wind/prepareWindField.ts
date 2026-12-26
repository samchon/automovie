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
 * with the mean, by Taylor advection.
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
  const direction: IAutoMovieVector3 = speed > 0
    ? Vector.scale(mean, 1 / speed)
    : { x: 0, y: 0, z: 0 };
  const meanAt = (y: number): IAutoMovieVector3 =>
    exponent === 0
      ? { ...mean }
      : Vector.scale(mean, powBinary64(Math.max(0, y) / height, exponent));
  return {
    ...(wind.density === undefined ? {} : { density: wind.density }),
    peak: speed > 0 && exponent > 0
      ? Infinity
      : waves.reduce((sum, { amplitude }) => sum + speed * amplitude, speed),
    at: (point, t) => {
      const local: IAutoMovieVector3 = meanAt(point.y);
      if (waves.length === 0) return local;
      const distance: number = (Vector.dot(direction, point) - speed * t) / length;
      let gust: number = 1;
      for (const { amplitude, number, phase } of waves)
        gust += amplitude * AutoMovieGeometryMath.cos(number * distance + phase);
      return Vector.scale(local, gust);
    },
    [windSpectrum]: (point) => {
      const along: number = Vector.dot(direction, point) / length;
      return {
        mean: meanAt(point.y),
        harmonics: waves.map(({ amplitude, number, phase }) => ({
          amplitude,
          rate: (speed * number) / length,
          phase: number * along + phase,
        })),
      };
    },
  };
}
