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
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "./prepareHipJoints";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareHumanFootPivotPlacement } from "../../foot-support/prepareHumanFootPivotPlacement";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { humanMountSpan } from "../mount-transfers/HumanMount";
import type { IHumanMountedSeatsContext } from "./HumanMountedSeats";
import type { IHumanMountedStirrupsProfile } from "./IHumanMountedStirrupsProfile";
import { humanMountedStirrupsProfile } from "./humanMountedStirrupsProfile";
import { HUMAN_MOUNTED_STIRRUPS_CLEAR } from "./HUMAN_MOUNTED_STIRRUPS_CLEAR";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";

/**
 * An out-of-saddle seat: both balls of the feet on their stirrups, the hips
 * behind them by the profile's share of the thigh, as high as the profile
 * sets, and the pelvis inclined forward.
 * Parameter context: The seat's context.
 * Parameter supports: The figure's supports: `leftFoot` and `rightFoot`.
 * Parameter seat: The out-of-saddle seat kind.
 * Returns: The posture.
 * When a stirrup lies outside its leg's band from the
 * hip the seat needs, narrowed at both ends by the carrier's slack so the
 * leg can follow the stirrup's rise and fall under a level pelvis, as when
 * the stirrups are too long to stand clear of the saddle, or when the seat
 * socket would not clear the saddle by `CLEAR`.
 */
export function humanMountedStirrupsSolve(
  context: IHumanMountedSeatsContext,
  supports: IAutoMovieMotionHumanMounted.ISupports,
  seat: IAutoMovieMotionHumanMounted.Seat,
): IAutoMovieMotionHumanPosture {
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const shape: IHumanMountedStirrupsProfile = humanMountedStirrupsProfile(seat);
  const slack: number = context.slack * shape.decouple;
  const facing: number = 360 * Math.round(entry.yaw / 360);
  const attitude: Pick<IAutoMovieMotionHumanPosture, SolveAttitude> = {
    yaw: facing,
    pitch: shape.pitch,
    roll: 0,
  };
  const turn: IAutoMovieQuaternion = humanPostureHeading(attitude);
  const feet: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = {
    left: prepareHumanFootPivotPlacement(body, "left", {
      type: "socket",
      socket: "ball",
    })(context.point(supports.leftFoot!), facing, 0),
    right: prepareHumanFootPivotPlacement(body, "right", {
      type: "socket",
      socket: "ball",
    })(context.point(supports.rightFoot!), facing, 0),
  };
  const ankles: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    feet.left.ankle,
    feet.right.ankle,
  )(0.5);
  const behind: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: ankles,
    yaw: facing,
  })({ x: 0, y: 0, z: -shape.back * m.thigh });

  // The height: the socket's clearance, or the hips where the knee's flexion leaves them over the ankles, and never higher than a leg can hold its stirrup through the carrier's rise and fall.
  const [near, far]: readonly [number, number] = humanMountSpan(body);
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const rest: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
    { x: 0, y: 0, z: 0 },
    turn,
    entry.joints.hips,
  );

  // The root stands where the hips' middle lies `back` behind the stirrups, or where the socket's clearance puts it, never less than clears the saddle's rise.
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    rest.left,
    rest.right,
  )(0.5);
  const lifted: IAutoMovieVector3 | undefined =
    shape.clear === undefined
      ? undefined
      : seatedPrepareRoot(body)(
          {
            x: 0,
            y: Math.max(shape.clear * m.thigh, HUMAN_MOUNTED_STIRRUPS_CLEAR + slack),
            z: behind.z,
          },
          attitude,
        );
  const anchor: IAutoMovieVector3 = lifted ?? {
    x: -middle.x,
    y: 0,
    z: behind.z - middle.z,
  };
  const r: number = ((shape.knee ?? 0) * Math.PI) / 180;
  const reach: number =
    (shape.knee === undefined
      ? far
      : Math.sqrt(
          m.thigh * m.thigh +
            m.shank * m.shank +
            2 * m.thigh * m.shank * Math.cos(r),
        )) - slack;
  // The highest the hips reach with one foot on its stirrup.
  const heightOver = (
    ankle: IAutoMovieVector3,
    hip: IAutoMovieVector3,
  ): number => {
    const across: number = Math.hypot(
      anchor.x + hip.x - ankle.x,
      anchor.z + hip.z - ankle.z,
    );
    return (
      ankle.y + Math.sqrt(Math.max(0, reach * reach - across * across)) - hip.y
    );
  };
  const top: number = Math.min(
    Infinity,
    heightOver(feet.left.ankle, rest.left),
    heightOver(feet.right.ankle, rest.right),
  );
  const root: IAutoMovieVector3 = {
    ...anchor,
    y: lifted === undefined ? top : Math.min(lifted.y, top),
  };
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
    root,
    turn,
    entry.joints.hips,
  );
  // Each stirrup stays inside the band its leg holds, the left first.
  const admit = (
    side: AutoMovieHumanSide,
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
  ): void => {
    const length: number = AutoMovieEngineVector3.distance(hip, ankle);
    if (length < near + slack || length > far - slack + 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `supports.${side}Foot`,
        value: length,
        feasible: {
          kind: "range",
          minimum: near + slack,
          maximum: far - slack,
          unit: "m",
        },
        reason: `the ${seat} seat puts the ${side} stirrup ${length.toFixed(3)} m from its hip, outside the leg's band: the stirrups are ${length > far - slack ? "too long to stand clear of the saddle" : "too short"}`,
        fix: "set the stirrups within the leg's reach for this seat, or ride seated",
      });
  };
  admit("left", hips.left, feet.left.ankle);
  admit("right", hips.right, feet.right.ankle);
  const posture: IAutoMovieMotionHumanPosture = {
    ...entry,
    ...attitude,
    root,
  };
  const socket: number = seatedPrepareSocket(body)(posture).y;
  if (socket < HUMAN_MOUNTED_STIRRUPS_CLEAR + slack)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `figures.${seat}`,
      value: socket,
      feasible: {
        kind: "range",
        minimum: HUMAN_MOUNTED_STIRRUPS_CLEAR + slack,
        maximum: null,
        unit: "m",
      },
      reason: `the ${seat} seat leaves the seat socket ${socket.toFixed(3)} m over the saddle, not clear of it, the legs holding their stirrups ${feet.left.ankle.y.toFixed(3)} m below it through the carrier's rise and fall of ${slack.toFixed(3)} m`,
      fix: "shorten the stirrups, or ride seated",
    });
  function leg(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
    return {
      point: feet[side].ankle,
      rotation: feet[side].rotation,
      bend: AutoMovieEngineVector3.add(
        hips[side],
        AutoMovieEngineVector3.scale(humanFrameForward(facing), m.thigh),
      ),
      planted: true,
      contact: prepareHumanFootOffset(body, side, "ball")(),
    };
  }
  return {
    ...posture,
    limbs: { leftLeg: leg("left"), rightLeg: leg("right") },
  };
}

/**
 * The alternatives of `SolveAttitude`'s site.
 */
type SolveAttitude = "yaw" | "pitch" | "roll";
