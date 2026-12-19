import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One press contact resolved to a site, hand, digit and travel. */
export interface IPressSitesAssignment {
  index: number;
  contact: IAutoMovieMotionHumanPartPressSites.IContact<string>;
  target: IAutoMovieMotionHumanPartPressSites.ITarget;
  frame: IAutoMovieRigidTransform;
  side: AutoMovieHumanSide;
  digit: IAutoMovieMotionHumanHand.DigitSurface;
  travel: number;
}
