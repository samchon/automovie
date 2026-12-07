import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/**
 * The discipline's own ranges of the mechanisms, which replace the generic
 * ones.
 */
export function readHumanVariationMechanisms(
  context: IAutoMovieMotionHumanActionContext,
  discipline: IAutoMovieMotionHumanVariation.IDiscipline | undefined,
): IAutoMovieMotionHumanVariation.IMechanisms | undefined {
  return (discipline ?? context.discipline)?.mechanisms;
}
