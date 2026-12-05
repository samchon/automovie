import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "./prepareHipJoints";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareHumanFootPivotPlacement } from "../../foot-support/prepareHumanFootPivotPlacement";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { humanMountSpan } from "../mount-transfers/HumanMount";
import type { IHumanMountedSeatsContext } from "./IHumanMountedSeatsContext";
import { HUMAN_MOUNTED_SEATS_CLEAR } from "./HUMAN_MOUNTED_SEATS_CLEAR";
import { HUMAN_MOUNTED_SEATS_OUT } from "./HUMAN_MOUNTED_SEATS_OUT";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";

/**
 * The side-saddle seat: the pelvis turned square to the carrier's front on
 * the seat bones it entered on, the right thigh over the fixed head with the
 * shank hanging clear of the carrier on the near side, and the ball of the
 * left foot on its stirrup.
 * Parameter context: The seat's context.
 * Parameter supports: The figure's supports: `rightThigh` and `leftFoot`.
 * Returns: The posture.
 * When the fixed head is not under the thigh between
 * its middle and the knee, when no turn of the shank up to `OUT` clears the
 * carrier, or when the stirrup is outside the left leg's band.
 */
export function humanMountedSeatsAside(
  context: IHumanMountedSeatsContext,
  supports: IAutoMovieMotionHumanMounted.ISupports,
): IAutoMovieMotionHumanPosture {
  const { body, entry } = context;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  // Square to the carrier's front: the model-aligned frame's heading on the turn nearest the entered one.
  const facing: number = 360 * Math.round(entry.yaw / 360);
  const attitude: Pick<IAutoMovieMotionHumanPosture, AsideAttitude> = {
    yaw: facing,
    pitch: entry.pitch,
    roll: 0,
  };
  const root: IAutoMovieVector3 = seatedPrepareRoot(body)(
    seatedPrepareSocket(body)(entry),
    attitude,
  );
  const turn: IAutoMovieQuaternion = humanPostureHeading(attitude);
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = prepareHipJoints(
    body,
  )(root, turn, entry.joints.hips);

  // The right thigh lies over the fixed head's top, the knee beyond it.
  const headId: string = supports.rightThigh!;
  const head: IAutoMovieVector3 = context.point(headId);
  const over: IAutoMovieVector3 = {
    ...head,
    y: head.y + (context.contact(headId).aperture ?? 0) / 2 + m.thighRadius,
  };
  const along: number = AutoMovieEngineVector3.distance(over, hips.right);
  if (along < 0.5 * m.thigh || along > m.thigh)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "supports.rightThigh",
      value: along,
      feasible: {
        kind: "range",
        minimum: 0.5 * m.thigh,
        maximum: m.thigh,
        unit: "m",
      },
      reason: `the fixed head ${headId} lies ${along.toFixed(3)} m along the right thigh, and it hooks under the thigh between its middle and the knee`,
      fix: "sit on a side saddle whose fixed head lies under the thigh, or a body whose thigh reaches it",
    });
  const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hips.right,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(over, hips.right),
      ),
      m.thigh,
    ),
  );

  // The ball of the left foot on its stirrup, the knee forward and out under the leaping head: each support's reach is admitted before the hanging shank is solved.
  const footId: string = supports.leftFoot!;
  const placed: IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanFootPivotPlacement(body, "left", {
      type: "socket",
      socket: "ball",
    })(context.point(footId), facing, 0);
  const [near, far]: readonly [number, number] = humanMountSpan(body);
  const reach: number = AutoMovieEngineVector3.distance(
    placed.ankle,
    hips.left,
  );
  if (reach < near || reach > far)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "supports.leftFoot",
      value: reach,
      feasible: { kind: "range", minimum: near, maximum: far, unit: "m" },
      reason: `the stirrup ${footId} lies ${reach.toFixed(3)} m from the left hip, outside the leg's band`,
      fix: "set the side saddle's stirrup within the left leg's reach",
    });
  // The shank hangs from the knee, turned out about the carrier's fore-and-aft axis only as far as clears the carrier.
  function ankleAt(degrees: number): IAutoMovieVector3 {
    const r: number = (degrees * Math.PI) / 180;
    return AutoMovieEngineVector3.add(knee, {
      x: m.shank * Math.sin(r),
      y: -m.shank * Math.cos(r),
      z: 0,
    });
  }
  function clears(degrees: number): boolean {
    return context.clear(knee, ankleAt(degrees)) >= m.shankRadius + HUMAN_MOUNTED_SEATS_CLEAR;
  }
  let high: number | undefined;
  for (let k: number = 0; k <= 15 && high === undefined; ++k)
    if (clears((HUMAN_MOUNTED_SEATS_OUT * k) / 15)) high = (HUMAN_MOUNTED_SEATS_OUT * k) / 15;
  if (high === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "supports.rightThigh",
      value: HUMAN_MOUNTED_SEATS_OUT,
      feasible: null,
      reason: `the right shank hanging from the fixed head ${headId} meets the carrier at every turn up to ${HUMAN_MOUNTED_SEATS_OUT} degrees`,
      fix: "use a side saddle whose fixed head lets the leg hang clear",
    });
  let low: number = Math.max(0, high - HUMAN_MOUNTED_SEATS_OUT / 15);
  for (let i: number = 0; i < 20 && high > 0; ++i) {
    const middle: number = (low + high) / 2;
    if (clears(middle)) high = middle;
    else low = middle;
  }
  const ankle: IAutoMovieVector3 = ankleAt(high);
  const bend: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    knee,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          knee,
          AutoMovieEngineVector3.prepareLerp(hips.right, ankle)(0.5),
        ),
      ),
      0.1,
    ),
  );

  const leftLeg: IAutoMovieHumanLimbGoal = {
    point: placed.ankle,
    rotation: placed.rotation,
    bend: prepareHumanFramePoint({ origin: hips.left, yaw: facing })({
      x: 0.35 * m.thigh,
      y: -0.3 * m.thigh,
      z: m.thigh,
    }),
    planted: true,
    contact: prepareHumanFootOffset(body, "left", "ball")(),
  };
  return {
    ...entry,
    ...attitude,
    root,
    limbs: {
      ...entry.limbs,
      leftLeg,
      rightLeg: {
        point: ankle,
        rotation: humanFrameTurn(facing),
        bend,
        planted: false,
      },
    },
  };
}

/**
 * The alternatives of `AsideAttitude`'s site.
 */
type AsideAttitude = "yaw" | "pitch" | "roll";
