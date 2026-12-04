import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IKneelFootKey } from "../../floor-support/kneeling/IKneelFootKey";
import { prepareKneelTuckedFoot } from "../../floor-support/kneeling/prepareKneelTuckedFoot";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import { humanFrameTurn } from "../../../posture/internal/humanFrameTurn";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";
import { prepareHumanFootPivotPlacement } from "../../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../../posture/internal/prepareHumanFootPoint";
import type { IHumanMountedSeatsContext } from "./IHumanMountedSeatsContext";
import { HUMAN_MOUNTED_SEATS_BENCH } from "./HUMAN_MOUNTED_SEATS_BENCH";

/*
 * The vaulter's bench: both knees a shank's radius over the pad with the
 * thighs upright, the feet tucked on their toes behind, the pelvis inclined
 * `BENCH.pitch` and the spine flexed `BENCH.spine` further toward the
 * handles.
 * Parameter context: The seat's context.
 * Parameter supports: The figure's supports: `leftKnee`, `rightKnee`, `leftHand`
 * and `rightHand`.
 * Returns: The posture.
 * When a knee falls off its surface, or a handle lies
 * beyond the arm's reach from the inclined shoulder.
 */
export function humanMountedSeatsBench(
  context: IHumanMountedSeatsContext,
  supports: IAutoMovieMotionHumanMounted.ISupports,
): IAutoMovieMotionHumanPosture {
  const { body, entry } = context;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const facing: number = 360 * Math.round(entry.yaw / 360);
  const attitude: Pick<IAutoMovieMotionHumanPosture, BenchAttitude> = {
    yaw: facing,
    pitch: HUMAN_MOUNTED_SEATS_BENCH.pitch,
    roll: 0,
  };
  const turn: IAutoMovieQuaternion = humanPostureHeading(attitude);
  const pad: IAutoMovieVector3 = context.point(supports.leftKnee!);
  const handles: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: context.point(supports.leftHand!),
    right: context.point(supports.rightHand!),
  };
  const kneeY: number = pad.y + m.shankRadius;
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const rest: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
    { x: 0, y: 0, z: 0 },
    turn,
    entry.joints.hips,
  );
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    rest.left,
    rest.right,
  )(0.5);
  const ahead: number = (handles.left.z + handles.right.z) / 2;
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    { x: 0, y: kneeY + m.thigh, z: ahead - m.thigh },
    middle,
  );
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
    root,
    turn,
    entry.joints.hips,
  );
  const legs: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const side of ["left", "right"] as const) {
    const id: string =
      side === "left" ? supports.leftKnee! : supports.rightKnee!;
    const surface: IAutoMovieAffordance = context.contact(id);
    const centre: IAutoMovieVector3 = context.point(id);
    const knee: IAutoMovieVector3 = { ...hips[side], y: kneeY };
    if (
      Math.abs(knee.x - centre.x) > (surface.width ?? 0) / 2 ||
      Math.abs(knee.z - centre.z) > (surface.depth ?? 0) / 2 ||
      Math.abs(centre.y - pad.y) >= 1e-9
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `supports.${side}Knee`,
        value: id,
        feasible: null,
        reason: `the ${side} knee of the bench falls off the surface ${id}`,
        fix: "kneel on a pad long and wide enough behind the handles",
      });
    const flat: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0, y: m.ankleHeight, z: 0 },
      rotation: humanFrameTurn(facing),
    };
    const toe: number = prepareHumanFootPoint(body, side, "mtp")()(flat).y;
    const foot: IKneelFootKey = prepareKneelTuckedFoot(body, side)(
      knee,
      facing,
      pad.y + toe,
    );
    const placed: IAutoMovieMotionHumanFoot.IPlacement =
      prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: "mtp",
      })(foot.at, foot.heading, foot.pitch);
    const leg: IAutoMovieHumanLimbGoal = {
      point: placed.ankle,
      rotation: placed.rotation,
      bend: AutoMovieEngineVector3.add(
        knee,
        AutoMovieEngineVector3.scale(humanFrameForward(facing), m.thigh),
      ),

      // The toes may reach past the pad, where the guideline lets the foot leave the back, so they bear nothing.
      planted: false,
    };
    if (side === "left") legs.leftLeg = leg;
    else legs.rightLeg = leg;
  }

  // The inclined trunk carries the shoulders forward over the handles; each handle must lie within the arm's reach.
  const lean: IAutoMovieQuaternion = humanPostureHeading({
    ...attitude,
    pitch: HUMAN_MOUNTED_SEATS_BENCH.pitch + HUMAN_MOUNTED_SEATS_BENCH.spine,
  });
  const shoulder: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.prepareLerp(hips.left, hips.right)(0.5),
    AutoMovieEngineQuaternion.rotateVector(lean, {
      x: 0,
      y: m.shoulderHeight - m.hipHeight,
      z: 0,
    }),
  );
  const arm: number = m.upperArm + m.forearm + m.hand / 2;
  for (const side of ["left", "right"] as const) {
    const gap: number = AutoMovieEngineVector3.distance(
      shoulder,
      handles[side],
    );
    if (gap > arm)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `supports.${side}Hand`,
        value: gap,
        feasible: { kind: "range", minimum: 0, maximum: arm, unit: "m" },
        reason: `the ${side} handle lies ${gap.toFixed(3)} m from the kneeling shoulder, beyond the arm's ${arm.toFixed(3)} m`,
        fix: "kneel nearer the handles, or use a body whose arms reach them",
      });
  }
  const spine: readonly [number, number, number] = entry.joints.spine ?? [
    0, 0, 0,
  ];
  return {
    ...entry,
    ...attitude,
    root,
    joints: {
      ...entry.joints,
      spine: [spine[0] + HUMAN_MOUNTED_SEATS_BENCH.spine, spine[1], spine[2]],
    },
    limbs: legs,
  };
}

/*
 * The alternatives of `BenchAttitude`'s site.
 */
type BenchAttitude = "yaw" | "pitch" | "roll";
