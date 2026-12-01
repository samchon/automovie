import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A limb's goal in the world, with the turns its closing leaves free.
 */
export interface IPreparedLimbGoal {
  /*
   * The wrist's or ankle's place, metres.
   */
  position: IAutoMovieVector3;

  /*
   * The hand's or foot's rotation.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * The swivel about the limb's line from its aim at the target, radians, a
   * left limb's as its mirror image turns: the frame of a limb fit's seed.
   */
  swivel: number;

  /*
   * The mid joint's clinical twist, radians.
   */
  twist: number;

  /*
   * The bend branch, 0 or 1; the one that comes nearest the target when absent.
   */
  branch?: number;
}
