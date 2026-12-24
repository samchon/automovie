import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeatureExtractor,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/**
 * Run an extractor on one view and check that its population is what the
 * extractor says of itself, before anything is matched with it.
 *
 * @param budgetPath Address of the budget in the input, for its refusal.
 */
export function observeRecoveryImageFeatures(
  view: IAutoMovieRecoveryCameraView,
  policy: IAutoMovieRecoveryCameraPolicy,
  budget: IAutoMovieRecoveryCameraBudget,
  extractor: IAutoMovieRecoveryImageFeatureExtractor,
  budgetPath: string = "$input.budget",
): IAutoMovieResult<
  IAutoMovieRecoveryImageFeaturesExtraction.IResult,
  IAutoMovieRecoveryError.ICameraBudget | IAutoMovieRecoveryError.IAdmission,
  null
> {
  const extracted: ReturnType<typeof extractor.extract> = extractor.extract(
    view,
    policy,
    budget,
  );
  if (!extracted.success)
    return {
      ...extracted,
      errors: extracted.errors.map((
        error: IAutoMovieRecoveryError.ICameraBudget,
      ): IAutoMovieRecoveryError.ICameraBudget => ({
        ...error,
        path: error.path.replace(/^\$input\.budget/u, (): string => budgetPath),
      })),
    };
  const { extractor: id, points } = extracted.value;
  if (id !== extractor.id)
    return refuseRecoveryAdmission(
      "$options.extractor.id", id,
      `Features that name their extractor, "${extractor.id}".`,
      "camera-features: the population names another extractor",
      "Return the extractor's own id with its features.",
    );
  const odd: number = points.findIndex(
    ({ descriptor }: (typeof points)[number]): boolean => descriptor.length !== extractor.length,
  );
  if (odd >= 0)
    return refuseRecoveryAdmission(
      "$options.extractor.length", points[odd]!.descriptor.length,
      `Descriptors of ${extractor.length} components.`,
      `camera-features: descriptor ${odd} has another length than its extractor states`,
      "State the length that the extractor really gives.",
    );
  return extracted;
}
