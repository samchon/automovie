import { AutoMovieEngineProduction } from "@automovie/engine";
import type {
  IAutoMovieProductionDesign,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionRenderTier,
} from "@automovie/interface";

/**
 * Project a production's frame format through a render tier.
 *
 * The final tier returns a copy of the source unchanged. A proxy scales width
 * and height by `resolutionScale`, rounding each down to an even pixel count of
 * at least 2, divides the exact frame rate by `frameStep` and reduces it, sets
 * `fps` to that rate's decimal value, and keeps the color space and crop.
 * The tier must already be admitted by `normalizeRenderTier`; this projection
 * does not admit it again. Throws when the source frame rate is invalid on the
 * proxy branch. Final returns the source copy before rate resolution and
 * performs no raster or rate admission.
 */
export function resolveProductionRenderTierFrameFormat(
  source: IAutoMovieProductionDesign["frameFormat"],
  tier: IAutoMovieProductionRenderTier,
): IAutoMovieProductionDesign["frameFormat"] {
  if (tier.kind === "final") return structuredClone(source);
  function even(value: number): number {
    return Math.max(2, Math.floor((value * tier.resolutionScale) / 2) * 2);
  }
  const sourceRate: IAutoMovieProductionFrameRate =
    AutoMovieEngineProduction.resolveProductionFrameRate(source);
  const frameRate: IAutoMovieProductionFrameRate =
    AutoMovieEngineProduction.canonicalProductionFrameRate({
      numerator: sourceRate.numerator,
      denominator: sourceRate.denominator * tier.frameStep,
    });
  return {
    width: even(source.width),
    height: even(source.height),
    fps: frameRate.numerator / frameRate.denominator,
    frameRate,
    colorSpace: source.colorSpace,
    ...(source.crop === undefined
      ? {}
      : { crop: structuredClone(source.crop) }),
  };
}
