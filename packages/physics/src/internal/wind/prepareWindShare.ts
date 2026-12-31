import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWind } from "@automovie/interface";

import type { IGustWave } from "./IGustWave";
import type { IWindShare } from "./IWindShare";
import { drawGusts } from "./drawGusts";

/**
 * Prepare how a stream grows with the height and swells with its gusts.
 *
 * The gusts of {@link drawGusts} move with the mean, by Taylor advection. Their phases of the
 * last second are kept, so all places of one second share them.
 *
 * @param speed The mean speed, metres per second. A stream without one draws no gusts.
 * @reference NREL/TP-5000-60429, equation 4-2: the growth with the height.
 */
export function prepareWindShare(
  speed: number,
  shear: IAutoMovieWind.IShear | undefined,
  gusts: IAutoMovieWind.IGusts | undefined,
): IWindShare {
  const grows: boolean = speed > 0 && shear !== undefined && shear.exponent > 0;
  const height: number = grows ? shear!.height : 1;
  const exponent: number = grows ? shear!.exponent : 0;
  const grow = (y: number): number =>
    grows ? AutoMovieGeometryMath.pow(Math.max(0, y) / height, exponent) : 1;
  if (speed <= 0 || gusts === undefined || gusts.intensity <= 0)
    return { harmonics: [], grow, swell: () => 1 };

  const { length } = gusts;
  const waves: readonly IGustWave[] = drawGusts(gusts);
  const count: number = waves.length;
  const harmonics: Float64Array = new Float64Array(4 * count);
  for (const [i, { amplitude, number, phase }] of waves.entries()) {
    const k: number = number / length;
    harmonics[4 * i] = amplitude;
    harmonics[4 * i + 1] = k;
    harmonics[4 * i + 2] = speed * k;
    harmonics[4 * i + 3] = phase;
  }
  const phases: Float64Array = new Float64Array(count);
  let bound: number | null = null;
  return {
    harmonics,
    grow,
    swell: (along, second) => {
      if (bound === null || !Object.is(second, bound)) {
        bound = second;
        for (let i: number = 0; i < count; ++i)
          phases[i] = harmonics[4 * i + 3]! - harmonics[4 * i + 2]! * second;
      }
      let swell: number = 1;
      for (let i: number = 0; i < count; ++i)
        swell +=
          harmonics[4 * i]! *
          AutoMovieGeometryMath.cos(harmonics[4 * i + 1]! * along + phases[i]!);
      return swell;
    },
  };
}
