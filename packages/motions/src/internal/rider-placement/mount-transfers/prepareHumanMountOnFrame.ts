import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkPoseIncline } from "../../trunk-pose/prepareHumanTrunkPoseIncline";
import { HUMAN_MOUNT_LEAN } from "./HUMAN_MOUNT_LEAN";
import { HUMAN_MOUNT_OPEN } from "./HUMAN_MOUNT_OPEN";
import type { IHumanMountOnFrameClimb } from "./IHumanMountOnFrameClimb";
import type { IHumanMountOnFrameFrame } from "./IHumanMountOnFrameFrame";
import { humanMountOnFrameCrossing } from "./humanMountOnFrameCrossing";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";

/**
 * The trajectory's reader.
 * Parameter c: The climb.
 * Returns: The frame at a second of the climb.
 */
export function prepareHumanMountOnFrame(
  c: IHumanMountOnFrameClimb,
): (t: number) => IHumanMountOnFrameFrame {
  const {
    body,
    seat,
    start,
    goal,
    climb,
    hop,
    final,
  }: IHumanMountOnFrameClimb = c;
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = {
    ...body.relaxed,
    ...body.upright.joints,
  };
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rootOf: ReturnType<typeof seatedPrepareRoot> = seatedPrepareRoot(
    body,
  );
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const finish: [AutoMovieHumanoidBone, readonly [number, number, number]][] =
    Object.entries(final.joints) as [
      AutoMovieHumanoidBone,
      readonly [number, number, number],
    ][];
  const across: readonly [number, number] = humanMountOnFrameCrossing(
    climb,
    seat.astride === true,
  );
  return (t: number): IHumanMountOnFrameFrame => {
    const crossed: number = share((t - across[0]) / (across[1] - across[0]));
    const socket: IAutoMovieVector3 = {
      x: start.x + (goal.x - start.x) * crossed,
      y:
        start.y +
        (goal.y + hop - start.y) * share((t - 0.1 * climb) / (0.45 * climb)) -
        hop * share((t - 0.55 * climb) / (0.25 * climb)),
      z: start.z + (goal.z - start.z) * crossed,
    };
    const settle: number = share((t - 0.6 * climb) / (0.4 * climb));
    const lean: number =
      t < 0.6 * climb
        ? HUMAN_MOUNT_LEAN * share(t / (0.4 * climb))
        : HUMAN_MOUNT_LEAN + (final.pitch - HUMAN_MOUNT_LEAN) * settle;
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...relaxed };
    for (const [bone, a] of finish) {
      const was: readonly [number, number, number] = joints[bone] ?? [0, 0, 0];
      joints[bone] = [
        was[0] + a[0] * settle,
        was[1] + a[1] * settle,
        was[2] + a[2] * settle,
      ];
    }
    // The hanging arms open out while the legs climb, clear of a thigh
    // the leading leg lifts, and close again as the body settles.
    const open: number =
      HUMAN_MOUNT_OPEN * share(t / (0.3 * climb)) * (1 - settle);
    const left: readonly [number, number, number] = joints.leftUpperArm ?? [
      0, 0, 0,
    ];
    joints.leftUpperArm = [left[0], left[1] + open, left[2]];
    const right: readonly [number, number, number] = joints.rightUpperArm ?? [
      0, 0, 0,
    ];
    joints.rightUpperArm = [right[0], right[1] + open, right[2]];
    const tilt: ReturnType<typeof incline> = incline(joints, lean);
    const yaw: number = c.yaw + c.turn * crossed;
    // A tipped or tilted seat, as a saddle on a grade, tips the pelvis with it as the body crosses onto it.
    const pitch: number = tilt.pitch + (seat.pitch ?? 0) * crossed;
    const roll: number = (seat.roll ?? 0) * crossed;
    return {
      root: rootOf(socket, { yaw, pitch, roll }),
      yaw,
      pitch,
      roll,
      joints: tilt.joints,
    };
  };
}
