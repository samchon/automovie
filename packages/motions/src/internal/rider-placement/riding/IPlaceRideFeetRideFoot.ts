import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Fit explicitly staged feet to the moving support and verify the displayed
 * soles.
 */
/**
 * A named foot bearing uses the same target for pose writing and admission.
 */
export interface IPlaceRideFeetRideFoot {
  /**
   * The rider's foot that bears.
   */
  side: AutoMovieHumanSide;

  /**
   * The supporting affordance on the carried model.
   */
  id: string;

  /**
   * The ball of the foot in its bone frame, metres.
   */
  contact: IAutoMovieVector3;

  /**
   * Read the support point and its outward normal in world coordinates.
   */
  at(
    t: number,
    frame?: IAutoMovieRigidTransform,
    state?: () => Readonly<Record<string, number>>,
  ): IAutoMovieMotionHumanProp.IPlacedPoint;
}
