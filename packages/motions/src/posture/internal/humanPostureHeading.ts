import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Compose the existing world-Y yaw, local-X pitch and local-Z roll using three
 * private fixed-axis readers. Angle reads and product grouping remain yaw, then
 * pitch, then roll, followed by the original final normalization.
 */
export function humanPostureHeading(
  posture: Pick<IAutoMovieMotionHumanPosture, HumanPostureHeadingPosture>,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      YAW(posture.yaw),
      AutoMovieEngineQuaternion.multiply(PITCH(posture.pitch), ROLL(posture.roll)),
    ),
  );
}

/*
 * Original numerical inverse of the shared heading convention.
 */
export namespace humanPostureHeading {
  /*
   * Read the original three world axes, then apply the same degree atan2/asin
   * formulas in order.
   */
  export function angles(
    rotation: IAutoMovieQuaternion,
  ): Pick<IAutoMovieMotionHumanPosture, HumanPostureHeadingAnglesResult> {
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 0,
      z: 1,
    });
    const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 1,
      y: 0,
      z: 0,
    });
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
    const degrees: number = 180 / Math.PI;
    const pitch: number =
      -Math.asin(Math.max(-1, Math.min(1, forward.y))) * degrees;
    // Pitched a quarter turn the forward axis is vertical, so yaw and roll
    // turn about the same line and only their difference is defined; the
    // readings of `forward` and of `left.y`/`up.y` are then rounding noise.
    // There the roll is read as zero and the whole turn as yaw, from the left
    // axis, which the pitch leaves level: the standard gimbal branch of a
    // Y-X-Z decomposition, exact at the singular pitch.
    if (Math.hypot(forward.x, forward.z) < GIMBAL)
      return {
        yaw: Math.atan2(-left.z, left.x) * degrees,
        pitch,
        roll: 0,
      };
    return {
      yaw: Math.atan2(forward.x, forward.z) * degrees,
      pitch,
      roll: Math.atan2(left.y, up.y) * degrees,
    };
  }
}

/*
 * The horizontal length of the forward axis below which the pitch is read as a
 * quarter turn. Above it the yaw's atan2 of two components of this size keeps
 * its error below the components' rounding (about 1e-16) over their length,
 * 1e-9 radians; below it the gimbal branch's error is at most this length in
 * radians.
 */
const GIMBAL: number = 1e-7;
/*
 * Private world-up yaw geometry.
 */
const YAW: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/*
 * Private intrinsic left-axis pitch geometry.
 */
const PITCH: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });

/*
 * Private intrinsic forward-axis roll geometry.
 */
const ROLL: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
/*
 * The alternatives of `HumanPostureHeadingPosture`'s site.
 */
type HumanPostureHeadingPosture = "yaw" | "pitch" | "roll";
/*
 * The alternatives of `HumanPostureHeadingAnglesResult`'s site.
 */
type HumanPostureHeadingAnglesResult = "yaw" | "pitch" | "roll";
