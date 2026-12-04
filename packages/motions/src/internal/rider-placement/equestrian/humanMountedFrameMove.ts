import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../../posture/internal/humanPostureHeadingAngles";
import { prepareCarryHumanPosture } from "../../../posture/internal/prepareCarryHumanPosture";

/*
 * A posture re-expressed from one frame to another: its world points and
 * goals carried rigidly, and its whole attitude, heading, pitch and roll,
 * turned by the frames' turn, the heading kept on the unwrapped branch the
 * posture had.
 * Parameter posture: The posture in `from`.
 * Parameter from: The frame the posture is given in.
 * Parameter to: The frame it is moved to.
 * Returns: The moved posture.
 */
export function humanMountedFrameMove(
  posture: IAutoMovieMotionHumanPosture,
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPosture {
  const carried: IAutoMovieMotionHumanPosture =
    prepareCarryHumanPosture(from)(posture)(to);
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    to.rotation,
    AutoMovieEngineQuaternion.inverse(from.rotation),
  );
  const attitude: Pick<IAutoMovieMotionHumanPosture, MoveAttitude> =
    humanPostureHeadingAngles(
      AutoMovieEngineQuaternion.multiply(turn, humanPostureHeading(posture)),
    );
  return {
    ...carried,
    yaw: attitude.yaw + 360 * Math.round((carried.yaw - attitude.yaw) / 360),
    pitch: attitude.pitch,
    roll: attitude.roll,
  };
}

/*
 * The alternatives of `MoveAttitude`'s site.
 */
type MoveAttitude = "yaw" | "pitch" | "roll";
