import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

/**
 * A contact and its target.
 */
export interface IPlacedContact {
  contact: IAutoMovieMotionHumanSupport.IContact;
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget;
}
