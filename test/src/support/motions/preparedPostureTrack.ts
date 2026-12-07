import type { IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

/**
 * A prepared posture overlay over a span that drives the listed limbs, its
 * posture neutral.
 */
export function preparedPostureTrack(
  start: number,
  end: number,
  driven: IAutoMovieMotionHumanPreparedPosture["driven"],
  over: boolean = true,
): IAutoMovieMotionHumanPreparedPosture {
  return {
    type: "posture",
    name: "overlay",
    slot: 0,
    start,
    end,
    over,
    channels: ["leftLeg", "rightLeg", "leftArm", "rightArm"],
    driven,
    read: () => ({
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }),
  };
}
