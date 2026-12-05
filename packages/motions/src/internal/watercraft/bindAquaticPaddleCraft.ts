import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../pool-transitions/prepareLiveHumanLegGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IAquaticPaddleCraftStroke } from "./IAquaticPaddleCraftStroke";
import type { Context as AquaticPostureContext } from "../aquatic-support/aquatic-posture/Context";
import { prepareContacts } from "../aquatic-support/aquatic-prop/prepareContacts";
import type { IGrip as IAquaticPropGrip } from "../aquatic-support/aquatic-prop/IGrip";
import { prepareGrip as aquaticPropPrepareGrip } from "../aquatic-support/aquatic-prop/prepareGrip";
import type { IContact as IAquaticPropContact } from "../aquatic-support/aquatic-prop/IContact";
import { prepareOf as humanSupportCarryPrepareOf } from "../carrier-support/human-support-carry/prepareOf";
import { posture as humanSupportCarryPosture } from "../carrier-support/human-support-carry/posture";
import { prepareRoot as seatedPrepareRoot } from "../seated-placement/seated/prepareRoot";

/**
 * The native canoe and kayak stance and its independently moving handheld
 * paddle.
 */
export function bindAquaticPaddleCraft(
  context: AquaticPostureContext,
  hull: string,
  paddle: string,
  canoe: boolean,
  side: AutoMovieHumanSide,
): IAquaticPaddleCraftStroke {
  const { body, offset: start } = context;
  const tool: IAutoMovieMotionHumanPropReader = context.prop(paddle);
  const carrier: IAutoMovieMotionHumanPropReader = context.prop(hull);
  const pose = canoe ? kneel(context, carrier, side) : sit(context, carrier);
  const names: Readonly<Record<AutoMovieHumanSide, string>> = canoe
    ? side === "left"
      ? { left: "shaftGrip", right: "topGrip" }
      : { left: "topGrip", right: "shaftGrip" }
    : { left: "leftGrip", right: "rightGrip" };
  // Both grips at a moment, read from one placement of the paddle.
  const handlesAt: ReturnType<typeof prepareContacts> =
    prepareContacts(tool, [
      { id: names.left, kind: "handle" },
      { id: names.right, kind: "handle" },
    ]);
  handlesAt(start);
  prepareContacts(
    tool,
    canoe
      ? [{ id: "bladeTip", kind: "surface" }]
      : [
          { id: "leftTip", kind: "surface" },
          { id: "rightTip", kind: "surface" },
        ],
  )(start);
  const grips: Record<AutoMovieHumanSide, IAquaticPropGrip> = {
    left: aquaticPropPrepareGrip(body, "left"),
    right: aquaticPropPrepareGrip(body, "right"),
  };

  return {
    lead: canoe ? 0.28 : 0,
    hands: SIDES.map(
      (hand): IAutoMovieMotionHumanContactWindow => ({
        part: `${hand}Hand`,
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: paddle, carries: false },
      }),
    ),
    posture(shape, t) {
      const posture: IAutoMovieMotionHumanPosture = pose(shape, t);
      const held: IAquaticPropContact[] = handlesAt(start + t);
      posture.limbs.leftArm = grips.left.hold(posture, held[0]!.world);
      posture.limbs.rightArm = grips.right.hold(posture, held[1]!.world);
      return posture;
    },
  };
}



const SIDES = ["left", "right"] as const;



const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Carry the actual entered half-kneel and change only the stroke's upper-body
 * joints.
 */
function kneel(
  { body, entry, offset: start }: AquaticPostureContext,
  hull: IAutoMovieMotionHumanPropReader,
  side: AutoMovieHumanSide,
): IStrokePose {
  const floor: IAquaticPropContact = prepareContacts(hull, [
    { id: "floor", kind: "surface" },
  ])(start)[0]!;
  const region =
    body.surfaces.regions[side === "left" ? "kneeLeft" : "kneeRight"];
  const front = side === "left" ? "right" : "left";
  const read = preparePoseBones(body, [region.bone])(entry.pose);
  const knee: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    )(read[AutoMovieEngineBoneIndex[region.bone]]!).point;
  const centers: IAutoMovieVector3[] = [knee, entry.feet[front].ankle];
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    floor.world.rotation,
  );
  const halfWidth: number = (floor.affordance.width ?? 0) / 2;
  const halfDepth: number = (floor.affordance.depth ?? 0) / 2;
  const misses: boolean = centers
    .map(
      (point): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, floor.world.translation),
        ),
    )
    .some(
      (point, i): boolean =>
        Math.abs(point.x) > halfWidth ||
        Math.abs(point.z) > halfDepth ||
        Math.abs(
          point.y -
            (i === 0 ? body.measure.shankRadius : body.measure.ankleHeight),
        ) > 0.025,
    );
  if (misses)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "support",
      value: hull.prop.subject,
      reason:
        "the selected knee and opposite foot must enter on the canoe floor",
      fix: "compose a half-kneel on the floor before the stroke",
    });
  const heading: IAutoMovieQuaternion = humanPostureHeading(entry.posture);
  const carryAt = humanSupportCarryPrepareOf(hull.frame(start), hull.frame);
  return (shape, t): IAutoMovieMotionHumanPosture => {
    const carry: IAutoMovieMotionHumanSupportCarry.ICarry = carryAt(start + t);
    const current: IAutoMovieMotionHumanPosture = humanSupportCarryPosture(
      carry,
      entry.posture,
    );
    return {
      ...current,
      ...humanPostureHeadingAngles(
        AutoMovieEngineQuaternion.multiply(carry.turn, heading),
      ),
      joints: {
        ...current.joints,
        spine: shape.joints.spine,
        chest: shape.joints.chest,
        neck: shape.joints.neck,
      },
      limbs: {
        leftLeg: current.limbs.leftLeg,
        rightLeg: current.limbs.rightLeg,
      },
    };
  };
}

/**
 * Fit the seat surface and both forefeet at the actual kayak brace angles.
 */
function sit(
  { body, offset: start }: AquaticPostureContext,
  hull: IAutoMovieMotionHumanPropReader,
): IStrokePose {
  // The seat and both foot plates at a moment, read from one placement.
  const seatedAt: ReturnType<typeof prepareContacts> =
    prepareContacts(hull, [
      { id: "seat", kind: "seat" },
      { id: "leftFoot", kind: "surface" },
      { id: "rightFoot", kind: "surface" },
    ]);
  seatedAt(start);
  const quarter = AutoMovieEngineQuaternion.prepareAxisAngle(UP)(90);
  const balls: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {
    left: prepareHumanFootOffset(body, "left", "ball")(),
    right: prepareHumanFootOffset(body, "right", "ball")(),
  };
  const goals = {
    left: prepareHumanLegGoal(body, "left"),
    right: prepareHumanLegGoal(body, "right"),
  };
  const rootAt = seatedPrepareRoot(body);
  function prepareLeg(
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    plate: IAquaticPropContact["world"],
  ) => IAutoMovieHumanLimbGoal {
    const contact: IAutoMovieVector3 = balls[side];
    const goal: ReturnType<typeof prepareHumanLegGoal> = goals[side];
    return (posture, plate): IAutoMovieHumanLimbGoal => {
      const rotation = AutoMovieEngineQuaternion.multiply(
        plate.rotation,
        quarter,
      );
      const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        plate.translation,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      );
      return { ...goal(posture, { ankle, rotation }, false), contact };
    };
  }
  const left: ReturnType<typeof prepareLeg> = prepareLeg("left");
  const right: ReturnType<typeof prepareLeg> = prepareLeg("right");
  return (shape, t): IAutoMovieMotionHumanPosture => {
    const live: IAquaticPropContact[] = seatedAt(start + t);
    const seat: IAquaticPropContact = live[0]!;
    const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      seat.world.translation,
      AutoMovieEngineQuaternion.rotateVector(seat.world.rotation, {
        x: 0,
        y: 0,
        z: -(seat.affordance.depth ?? 0) / 2,
      }),
    );
    const posture: IAutoMovieMotionHumanPosture = {
      ...shape,
      ...humanPostureHeadingAngles(seat.world.rotation),
      limbs: {},
    };
    posture.root = rootAt(center, posture);
    posture.limbs.leftLeg = left(posture, live[1]!.world);
    posture.limbs.rightLeg = right(posture, live[2]!.world);
    return posture;
  };
}



type IStrokePose = (
  shape: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture;
