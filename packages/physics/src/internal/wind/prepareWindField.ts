import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindShare } from "./IWindShare";
import { prepareWindShare } from "./prepareWindShare";
import { windSpectrum } from "./windSpectrum";

/**
 * Bind shear and seeded gusts before sampling the wind.
 *
 * {@link prepareWindShare} owns how the mean grows with the height and swells with
 * the gusts. Samples at the same second share the phases of the gusts.
 *
 * @param wind A wind that `readWind` has read.
 */
export function prepareWindField(wind: IAutoMovieWind): IPreparedWindField {
  const mean: IAutoMovieVector3 = { ...wind.mean };
  const speed: number = AutoMovieGeometryVector3.length(mean);
  const { harmonics, grow, swell }: IWindShare = prepareWindShare(
    speed, wind.shear, wind.gusts,
  );
  const gusty: boolean = harmonics.length > 0;
  let peak: number = speed;
  for (let i: number = 0; i < harmonics.length; i += 4)
    peak += speed * harmonics[i]!;
  const { x: dirX, y: dirY, z: dirZ }: IAutoMovieVector3 = gusty
    ? AutoMovieGeometryVector3.scale(mean, 1 / speed)
    : { x: 0, y: 0, z: 0 };
  return {
    ...(wind.density === undefined ? {} : { density: wind.density }),
    wind,
    peak: speed > 0 && (wind.shear?.exponent ?? 0) > 0 ? Infinity : peak,
    at: (point, t) => {
      // Finish borrowed reads before touching the shared phase workspace.
      const { x, y, z } = point;
      const scale: number = grow(y);
      // Shear leaves no wind at the ground for a gust to change.
      if (scale === 0) return { x: 0, y: 0, z: 0 };
      const gust: number = gusty ? swell(dirX * x + dirY * y + dirZ * z, t) : 1;
      return { x: mean.x * scale * gust, y: mean.y * scale * gust, z: mean.z * scale * gust };
    },
    [windSpectrum]: ({ x, y, z }) => ({
      mean: AutoMovieGeometryVector3.scale(mean, grow(y)),
      along: gusty ? dirX * x + dirY * y + dirZ * z : 0,
      harmonics,
    }),
  };
}
