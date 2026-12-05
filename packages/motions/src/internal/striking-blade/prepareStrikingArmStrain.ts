import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanStrikingHeld, IAutoMovieVector3 } from "@automovie/interface";

/** Measure the length mismatch of the shoulder-to-elbow link at a candidate straight-wrist hand frame. */
export function prepareStrikingArmStrain(
  arm: IStrikingStrainArm,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  shoulder: IAutoMovieVector3,
) => number {
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    shoulder: IAutoMovieVector3,
  ): number => {
    const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.subtract(
        frame.point,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, arm.grip),
      ),
      AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, arm.fingers),
        arm.forearm,
      ),
    );
    return Math.abs(
      AutoMovieEngineVector3.distance(elbow, shoulder) - arm.upperArm,
    );
  };
}

interface IStrikingStrainArm {
  /**
   * The grip's offset in the hand's frame, metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The fingers' direction in the hand's frame.
   */
  fingers: IAutoMovieVector3;

  /**
   * The forearm, metres.
   */
  forearm: number;

  /**
   * The upper arm, metres.
   */
  upperArm: number;
}
