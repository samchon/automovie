import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPair } from "./IPair";

/**
 * A body collider shape's prepared readers.
 */
export interface IShape {
  /**
   * Its world bounds at a pose.
   */
  bounds: (
    pose: IAutoMovieRigidTransform,
  ) => IAutoMoviePhysicalShapeBounds.IResult;

  /**
   * Its distance to each shape of each fixture, in the fixtures' order.
   */
  pairs: IPair[];
}
