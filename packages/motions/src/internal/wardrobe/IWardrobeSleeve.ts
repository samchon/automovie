
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Two display grip targets lie on opposite sides of a real sleeve.
 */
export interface IWardrobeSleeve {
  /**
   * Clear of the opening on the approach side.
   */
  before: IAutoMovieRigidTransform;
  /**
   * Clear of the outlet after passage.
   */
  after: IAutoMovieRigidTransform;
  /**
   * Ratio of the passage at which the hand's grip point crosses the opening
   * plane.
   */
  passage: number;
}
