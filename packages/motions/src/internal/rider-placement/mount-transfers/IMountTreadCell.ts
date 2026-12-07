import type {
  AutoMovieEnginePhysics,
  AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";

/**
 * A placed profile cell and its actual axis projections.
 */
export interface IMountTreadCell extends IPrepareMountSeatSolid {
  /**
   * The bone the actual cell follows.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * Its bounds in the tread's own frame.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  owner: IAutoMovieRigidTransform;
  solid: AutoMovieEnginePhysicsGjkTypes.ISolid;
  patch: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeContactManifold>;
}
