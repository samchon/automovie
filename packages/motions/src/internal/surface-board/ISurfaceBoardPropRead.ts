import type { IAutoMovieMotionHumanPropReader, IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The prop and its pose reader from the board contact context.
 */
export interface ISurfaceBoardPropRead {
  prop: Pick<IAutoMovieMotionHumanPropReader["prop"], "affordances">;
  frame(seconds: number): IAutoMovieRigidTransform;
}
