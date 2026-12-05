import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Where the weapon touched the met body at the stop.
 */
export interface IHumanWeaponRideContact {
  /**
   * The weapon's axis point nearest the met body, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The unit normal out of the met body toward the weapon.
   */
  normal: IAutoMovieVector3;

  /**
   * The met body's bone the contact lies on.
   */
  bone: AutoMovieHumanoidBone;
}
