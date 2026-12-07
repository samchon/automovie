import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody, IAutoMovieVector3, IAutoMovieResolveMutualGoal } from "@automovie/interface";

/**
 * The record of `IKindProps`'s site.
 */
export type IHandshakeMeetingKindProps = {
  side: AutoMovieHumanSide;
  pump: number;
  shake: number;
  arm: (
    body: IAutoMovieMotionHumanBody,
  ) => (shoulder: IAutoMovieVector3) => IAutoMovieResolveMutualGoal.ISide;
};
