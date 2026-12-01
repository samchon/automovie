import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A Roman ride's stance, one foot on each of two seats: the hips a hip height
 * above the seats' middle, heading along the seats' mean forward, each ankle an
 * ankle height above its seat and planted, each knee bending toward a point a
 * shank ahead of and above its foot.
 * Parameter measure: The body's heights and shank.
 * Parameter entry: The entry posture the stance keeps the rest of.
 * Returns: The standing posture, by the left and the right seat's frame.
 */
export function prepareHumanRomanStance(
  measure: Pick<IAutoMovieBodyMeasure, "ankleHeight" | "shank" | "hipHeight">,
  entry: IAutoMovieMotionHumanPosture,
): (
  left: IAutoMovieRigidTransform,
  right: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanPosture {
  const { shank }: typeof measure = measure;
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const hip: IAutoMovieVector3 = { x: 0, y: measure.hipHeight, z: 0 };
  const ankle: IAutoMovieVector3 = { x: 0, y: measure.ankleHeight, z: 0 };
  const rise: IAutoMovieVector3 = { x: 0, y: shank, z: 0 };
  return (left, right) => {
    const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineQuaternion.rotateVector(left.rotation, forward),
      AutoMovieEngineQuaternion.rotateVector(right.rotation, forward),
    );
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      left.position,
      right.position,
    )(0.5);
    const level: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: ahead.x,
      y: 0,
      z: ahead.z,
    });
    const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(level, shank),
      rise,
    );
    return {
      ...entry,
      root: AutoMovieEngineVector3.add(middle, hip),
      yaw: (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {
        leftLeg: {
          point: AutoMovieEngineVector3.add(left.position, ankle),
          bend: AutoMovieEngineVector3.add(left.position, knee),
          planted: true,
        },
        rightLeg: {
          point: AutoMovieEngineVector3.add(right.position, ankle),
          bend: AutoMovieEngineVector3.add(right.position, knee),
          planted: true,
        },
      },
    };
  };
}

/*
 * The Roman ride's stance.
 */
export namespace humanRomanStance {
  /*
   * The seats' spacing the legs can stand across: at least the hips' own width,
   * at most both legs spread 30 degrees from the vertical beside it.
   * Parameter measure: The body's legs and hips.
   * Returns: The least and the greatest spacing, metres.
   */
  export function span(
    measure: Pick<IAutoMovieBodyMeasure, "thigh" | "shank" | "hipHalfWidth">,
  ): readonly [narrowest: number, widest: number] {
    return [
      2 * measure.hipHalfWidth,
      2 * (measure.thigh + measure.shank) * Math.sin(Math.PI / 6) +
        2 * measure.hipHalfWidth,
    ];
  }
}
