import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A palm laid flat on the floor whose wrist would have to extend past its range
 * to hold it rises about the knuckles (`of`), as a foot's heel rises about the
 * toes' joint.
 */
export namespace GymnasticsPalmRise {
  /*
   * A palm laid flat whose heel has risen about the knuckles.
   */
  export interface IRise {
    /*
     * The arm goal, the hand turned about the knuckles.
     */
    goal: IAutoMovieHumanLimbGoal;

    /*
     * The fingers' proximal joints, extended by the rise so they stay flat.
     */
    joints: IAutoMovieMotionHumanPosture["joints"];
  }

  /*
   * The knuckles' offset from the wrist in the hand's frame.
   * Parameter hand: The posed hand bone.
   * Parameter middle: The posed middle finger's proximal bone, whose origin is the
   * middle knuckle.
   * Returns: Metres in the hand's frame.
   */
  export function knuckle(
    hand: IAutoMovieResolvedBone,
    middle: IAutoMovieResolvedBone,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.worldRotation),
      AutoMovieEngineVector3.subtract(middle.worldPosition, hand.worldPosition),
    );
  }
}
