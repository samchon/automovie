import {
  AutoMovieGeometryFilmPassOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieFilmOptics } from "@automovie/interface";

import type { IAutoMovieRenderFilmGlareKernel } from "../../scene/lighting/IAutoMovieRenderFilmGlareKernel";

/**
 * Plan how the final pass blurs a linear frame `height` pixels tall by each
 * glare kernel: the pyramid level it is blurred at and the blurs with their taps
 * there.
 *
 * The pyramid halves pixel deviations while both axes have at least four
 * pixels of deviation. A narrower kernel starts at full resolution. Geometry
 * divides a long streak into passes with at most four steps of deviation.
 *
 * The taps are the Gaussian sampled at whole steps out to three deviations and
 * normalized so the centre tap plus twice every other sums to one, which keeps
 * each kernel's energy exactly; `weights[0]` is the centre.
 *
 * @reference [Filter Effects Module Level 1, feGaussianBlur](https://www.w3.org/TR/filter-effects-1/#feGaussianBlurElement).
 *   Three standard deviations retain over 99 percent of a continuous normal
 *   distribution on either axis. Rounding the radius up gives at most 12
 *   positive offsets per pass. Planning costs one walk down the levels per
 *   kernel and constant work per blur, with no truncation of the pass list.
 *
 * Throws when `height` is not a positive safe integer.
 */
export function planFilmGlareImplementation(
  height: number,
  kernels: readonly IAutoMovieFilmOptics.IGlareKernel[],
): IAutoMovieRenderFilmGlareKernel[] {
  if (!Number.isSafeInteger(height) || height <= 0)
    throw new Error(
      `A glare plan needs a positive whole frame height, got ${height}`,
    );
  const levels: number[] = AutoMovieGeometryFilmPassOperations.filmGlareLevels(
    height,
    kernels,
  );
  return AutoMovieGeometryFilmPassOperations.filmGlareBlurs(height, kernels).map(
    (blurs, index: number): IAutoMovieRenderFilmGlareKernel => ({
      weight: kernels[index]!.weight,
      level: levels[index]!,
      blurs: blurs.map(({ x, y, deviation }) => {
        const raw: number[] = Array.from(
          { length: Math.max(1, Math.ceil(3 * deviation)) + 1 },
          (_: unknown, offset: number): number =>
            AutoMovieGeometryMath.exp((-offset * offset) / (2 * deviation * deviation)),
        );
        const total: number =
          raw.reduce((sum: number, value: number): number => sum + 2 * value, 0) -
          raw[0]!;
        return { x, y, weights: raw.map((value: number): number => value / total) };
      }),
    }),
  );
}
