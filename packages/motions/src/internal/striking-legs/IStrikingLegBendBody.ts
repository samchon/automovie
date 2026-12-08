import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/** The body measurements used by the staged leg bend. */
export interface IStrikingLegBendBody {
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "shank">;
}
