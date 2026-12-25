import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import type { IRecoveryImageOctave } from "./IRecoveryImageOctave";
import { RECOVERY_SCALE_SPACE_RULES } from "./RECOVERY_SCALE_SPACE_RULES";
import { createRecoveryImageOctaves } from "./createRecoveryImageOctaves";
import { describeRecoveryImageFeature } from "./describeRecoveryImageFeature";
import { findRecoveryScaleExtrema } from "./findRecoveryScaleExtrema";
import { measureRecoveryFeatureOrientations } from "./measureRecoveryFeatureOrientations";

/**
 * Observe the blobs of one picture by the scale-invariant feature transform.
 *
 * Each blob has a place, a size and one or more orientations, and a description
 * of the slopes around it that turns and grows with it. A subject that is
 * larger or turned in another picture therefore keeps its descriptions. The
 * size is that of the Gaussian blob which answers most strongly at that scale.
 *
 * When there are more blobs than the budget allows, those farthest from a
 * stronger one stay, so that the features cover the picture.
 *
 * @reference [Pillow](https://github.com/python-pillow/Pillow): the weights of a grey
 * value
 * @reference [Pillow](https://github.com/python-pillow/Pillow): ITU-R BT.601 fixed-point luminance weights
 * @param budgetPath Address of the budget in the input, for its refusal.
 * @returns The features, in original integer-pixel-centre coordinates; no
 *   feature is a verified material identity.
 * @see https://doi.org/10.1023/B:VISI.0000029664.99615.94
 * @see https://www.microsoft.com/en-us/research/wp-content/uploads/2005/06/cvpr05.pdf
 */
export function extractRecoveryImageFeatures(
  view: IAutoMovieRecoveryCameraView,
  policy: IAutoMovieRecoveryCameraPolicy,
  budget: IAutoMovieRecoveryCameraBudget,
  budgetPath: string = "$input.budget",
): IAutoMovieResult<IAutoMovieRecoveryImageFeaturesExtraction.IResult, IAutoMovieRecoveryError.ICameraBudget, null> {
  const { rgb8, width, height } = view;
  const { firstSigma, intervals, contrast, edgeRatio } = RECOVERY_SCALE_SPACE_RULES;
  // ITU-R BT.601 fixed-point luminance weights.
  const grey: Float64Array = Float64Array.from(
    { length: width * height },
    (_: unknown, at: number): number =>
      (19595 * rgb8[3 * at]! + 38470 * rgb8[3 * at + 1]! + 7471 * rgb8[3 * at + 2]!) / (65536 * 255),
  );
  const candidates: ICandidate[] = [];
  let rawResponses: number = 0;
  for (const octave of createRecoveryImageOctaves(grey, width, height)) {
    const found: ReturnType<typeof findRecoveryScaleExtrema> = findRecoveryScaleExtrema(
      octave,
      policy.minimumFeatureContrast ?? contrast,
      policy.maximumFeatureEdgeRatio ?? edgeRatio,
    );
    rawResponses += found.observed;
    for (const { x, y, layer, contrast: response } of found.extrema) {
      const nearest: number = Math.min(
        intervals,
        Math.max(1, Math.round(layer)),
      );
      // Only the layers that a feature names stay in memory.
      const picture: Float32Array = octave.layers[nearest]!;
      const sigma: number = firstSigma * 2 ** (layer / intervals);
      for (
        const angle of
        measureRecoveryFeatureOrientations(
          picture,
          octave.width,
          octave.height,
          x,
          y,
          sigma,
        )
      ) {
        if (candidates.length === budget.maxCandidates)
          return refuseRecoveryCameraBudget(
            `${budgetPath}.maxCandidates`, candidates.length + 1, budget.maxCandidates,
            "camera-features: valid candidate budget exhausted",
          );
        candidates.push({
          x,
          y,
          sigma,
          angle,
          response,
          picture,
          width: octave.width,
          height: octave.height,
          spacing: octave.spacing,
          radiusSquared: Infinity,
        });
      }
    }
  }
  // Adaptive non-maximal suppression of Brown, Szeliski and Winder.
  for (const candidate of candidates) {
    const threshold: number = candidate.response / policy.suppressionRobustness;
    for (const other of candidates)
      if (other.response > threshold)
        candidate.radiusSquared = Math.min(
          candidate.radiusSquared,
          (candidate.x * candidate.spacing - other.x * other.spacing) ** 2 +
            (candidate.y * candidate.spacing - other.y * other.spacing) ** 2,
        );
  }
  candidates.sort(
    (a: ICandidate, b: ICandidate): number =>
      (a.radiusSquared === b.radiusSquared ? 0 : b.radiusSquared - a.radiusSquared) ||
      b.response - a.response ||
      a.spacing - b.spacing ||
      a.y - b.y ||
      a.x - b.x ||
      a.angle - b.angle,
  );
  const selected: ICandidate[] = candidates.slice(0, budget.maxFeatures);
  const points: IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint[] = [];
  for (
    const { x, y, sigma, angle, response, picture, spacing, ...size } of
    selected
  ) {
    const descriptor: Float64Array | null = describeRecoveryImageFeature(
      picture,
      size.width,
      size.height,
      x,
      y,
      sigma,
      angle,
    );
    if (descriptor === null) continue;
    points.push({
      point: [x * spacing, y * spacing],
      // The difference of the blurs `s` and `q s` answers most strongly to a
      // blob of their geometric mean.
      scale: sigma * 2 ** (1 / (2 * intervals)) * spacing,
      orientationRadians: angle,
      response,
      descriptor,
    });
  }
  return {
    success: true,
    value: {
      extractor: RECOVERY_SCALE_SPACE_RULES.id,
      points,
      rawResponses,
      validCandidates: candidates.length,
      selectedBeforeDescriptor: selected.length,
      zeroDescriptors: selected.length - points.length,
    },
  };
}

/** One oriented blob in the samples of its octave. */
interface ICandidate extends Pick<
  IRecoveryImageOctave,
  "width" | "height" | "spacing"
> {
  readonly x: number;
  readonly y: number;
  readonly sigma: number;
  readonly angle: number;
  readonly response: number;
  readonly picture: Float32Array;
  /** Squared distance in pixels to the nearest clearly stronger blob. */
  radiusSquared: number;
}
