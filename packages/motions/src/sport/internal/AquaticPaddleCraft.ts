import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";

import { seated } from "../../everyday/internal/seated";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { AquaticPosture } from "./AquaticPosture";
import { AquaticProp } from "./AquaticProp";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";

/*
 * The native canoe and kayak stance and its independently moving handheld
 * paddle.
 */
export namespace AquaticPaddleCraft {
  /*
   * One native boat stance and paddle's two grip windows.
   */
  export interface IStroke {
    /*
     * Both hands grip the same independently posed paddle prop.
     */
    hands: IAutoMovieMotionHumanContactWindow[];
    /*
     * Action seconds to establish the grips before the first catch.
     */
    lead: number;
    /*
     * Current hull-bearing pose and both fitted anatomical grip goals.
     */
    posture(
      shape: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture;
  }

  /*
   * Fit the appropriate craft stance and both hands to the displayed prop.
   */
  export function bind(
    context: AquaticPosture.Context,
    hull: string,
    paddle: string,
    canoe: boolean,
    side: AutoMovieHumanSide,
  ): IStroke {
    const { body, start } = context;
    const tool: IAutoMovieMotionHumanPropReader = context.prop(paddle);
    const carrier: IAutoMovieMotionHumanPropReader = context.prop(hull);
    const pose = canoe ? kneel(context, carrier, side) : sit(context, carrier);
    const names: Readonly<Record<AutoMovieHumanSide, string>> = canoe
      ? side === "left"
        ? { left: "shaftGrip", right: "topGrip" }
        : { left: "topGrip", right: "shaftGrip" }
      : { left: "leftGrip", right: "rightGrip" };
    const handles: Readonly<
      Record<AutoMovieHumanSide, ReturnType<typeof AquaticProp.prepareContact>>
    > = {
      left: AquaticProp.prepareContact(tool, names.left, "handle"),
      right: AquaticProp.prepareContact(tool, names.right, "handle"),
    };
    for (const hand of SIDES) handles[hand](start);
    if (canoe) AquaticProp.prepareContact(tool, "bladeTip", "surface")(start);
    else
      for (const hand of SIDES)
        AquaticProp.prepareContact(tool, `${hand}Tip`, "surface")(start);
    const grips: Record<AutoMovieHumanSide, AquaticProp.IGrip> = {
      left: AquaticProp.prepareGrip(body, "left"),
      right: AquaticProp.prepareGrip(body, "right"),
    };

    return {
      lead: canoe ? 0.28 : 0,
      hands: SIDES.map(
        (hand): IAutoMovieMotionHumanContactWindow => ({
          part: `${hand}Hand`,
          kind: "grip",
          from: 0,
          to: 1,
          support: { kind: "prop", subject: paddle, carries: false },
        }),
      ),
      posture(shape, t) {
        const posture: IAutoMovieMotionHumanPosture = pose(shape, t);
        for (const hand of SIDES)
          posture.limbs[`${hand}Arm`] = grips[hand].hold(
            posture,
            handles[hand](start + t).world,
          );
        return posture;
      },
    };
  }
}

const SIDES = ["left", "right"] as const;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Carry the actual entered half-kneel and change only the stroke's upper-body
 * joints.
 */
function kneel(
  { body, entry, start }: AquaticPosture.Context,
  hull: IAutoMovieMotionHumanPropReader,
  side: AutoMovieHumanSide,
): IStrokePose {
  const floor: AquaticProp.IContact = AquaticProp.prepareContact(
    hull,
    "floor",
    "surface",
  )(start);
  const region =
    body.surfaces.regions[side === "left" ? "kneeLeft" : "kneeRight"];
  const front = side === "left" ? "right" : "left";
  const read = poseBones(body, entry.pose, [region.bone]);
  const knee: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      region,
      read[AutoMovieEngineBoneIndex[region.bone]]!,
    ).point;
  const centers: IAutoMovieVector3[] = [knee, entry.feet[front].ankle];
  const misses: boolean = centers
    .map(
      (point): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(floor.world.rotation),
          AutoMovieEngineVector3.subtract(point, floor.world.translation),
        ),
    )
    .some(
      (point, i): boolean =>
        Math.abs(point.x) > (floor.affordance.width ?? 0) / 2 ||
        Math.abs(point.z) > (floor.affordance.depth ?? 0) / 2 ||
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
  return (shape, t): IAutoMovieMotionHumanPosture => {
    const carry: IAutoMovieMotionHumanSupportCarry.ICarry =
      HumanSupportCarry.of(hull.frame, start, start + t);
    const current: IAutoMovieMotionHumanPosture = HumanSupportCarry.posture(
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

/*
 * Fit the seat surface and both forefeet at the actual kayak brace angles.
 */
function sit(
  { body, start }: AquaticPosture.Context,
  hull: IAutoMovieMotionHumanPropReader,
): IStrokePose {
  const seatAt = AquaticProp.prepareContact(hull, "seat", "seat");
  const plateAt: Readonly<
    Record<AutoMovieHumanSide, ReturnType<typeof AquaticProp.prepareContact>>
  > = {
    left: AquaticProp.prepareContact(hull, "leftFoot", "surface"),
    right: AquaticProp.prepareContact(hull, "rightFoot", "surface"),
  };
  seatAt(start);
  for (const foot of SIDES) plateAt[foot](start);
  const quarter = AutoMovieEngineQuaternion.fromAxisAngle(UP, 90);
  const balls: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {
    left: humanFootOffset(body, "left", "ball"),
    right: humanFootOffset(body, "right", "ball"),
  };
  return (shape, t): IAutoMovieMotionHumanPosture => {
    const seat: AquaticProp.IContact = seatAt(start + t);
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
    posture.root = seated.root(body, center, posture);
    for (const side of SIDES) {
      const plate = plateAt[side](start + t).world;
      const rotation = AutoMovieEngineQuaternion.multiply(
        plate.rotation,
        quarter,
      );
      const contact: IAutoMovieVector3 = { ...balls[side] };
      const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        plate.translation,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      );
      posture.limbs[`${side}Leg`] = {
        ...AutoMovieMotionHumanLeg.goal(
          body,
          posture,
          side,
          { ankle, rotation },
          false,
        ),
        contact,
      };
    }
    return posture;
  };
}

type IStrokePose = (
  shape: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture;
