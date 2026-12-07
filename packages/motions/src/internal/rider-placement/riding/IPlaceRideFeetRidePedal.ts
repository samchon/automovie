import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot already resting on a part preserves its entry offset during a ride.
 */
export interface IPlaceRideFeetRidePedal {
  /**
   * The rider's foot on the part.
   */
  side: AutoMovieHumanSide;

  /**
   * The part's point on the carried model.
   */
  id: string;

  /**
   * The point in the world when the ride begins, metres.
   */
  began: IAutoMovieVector3;
}
