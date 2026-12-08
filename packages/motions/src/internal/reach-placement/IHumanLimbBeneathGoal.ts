import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The goal a limb track beneath holds at a second.
 */
export interface IHumanLimbBeneathGoal {
  /** The wrist's or ankle's place in the input's frame, metres. */
  point: IAutoMovieVector3;

  /** The hand's or foot's rotation in that frame. */
  rotation: IAutoMovieQuaternion;

  /** The input's world frame at the second; absent in the world. */
  frame?: IAutoMovieRigidTransform;

  /** The wrist's or ankle's place in the world, metres. */
  world: IAutoMovieVector3;
}
