import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One foot of the glide: its limb and standing knee goal, the rotation it
 * entered with, its sole in the glide's frame with the tangent it turns to and
 * the sole's offset from the ankle.
 */
export interface ILeg {
  limb: "leftLeg" | "rightLeg";
  knee: IAutoMovieHumanLimbGoal;
  entered: IAutoMovieQuaternion;
  local: IAutoMovieVector3;
  toe: IAutoMovieQuaternion;
  offset: IAutoMovieVector3;
}
