import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../../posture/internal/HUMAN_FOOT_BEARING";
import { prepareHumanFootOffset } from "../../../posture/internal/prepareHumanFootOffset";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import type { IPlaceRideFeetSupports } from "./IPlaceRideFeetSupports";
import type { IPlaceRideFeetRidePedal } from "./IPlaceRideFeetRidePedal";
import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";
import type { IPlaceRideFeetRetained } from "./IPlaceRideFeetRetained";
import { placeRideFeetRetain } from "./placeRideFeetRetain";

/*
 * Distinguish acquired supports from an existing plant or pedal.
 */
export function placeRideFeetSupports(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  support: IAutoMovieMotionHumanPropReader,
): IPlaceRideFeetSupports {
  const { feet, on, placeFeet }: IAutoMovieMotionHumanRide.IParams =
    context.params;
  const { limbs }: IAutoMovieMotionHumanPosture = context.entry.posture;
  const pedals: IPlaceRideFeetRidePedal[] = [];
  const placed: IPlaceRideFeetRideFoot[] = [];
  const retained: IPlaceRideFeetRetained[] = [];
  for (const side of ["left", "right"] as const) {
    const id: string | undefined = side === "left" ? feet?.left : feet?.right;
    if (id === undefined) continue;
    const goal: IAutoMovieHumanLimbGoal | undefined =
      side === "left" ? limbs.leftLeg : limbs.rightLeg;
    const rest: IAutoMovieMotionHumanProp.IPointsEntry | undefined =
      support.prop.points[id];
    if (rest === undefined || goal === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "feet",
        value: id,
        feasible: {
          kind: "alternatives",
          values: Object.keys(support.prop.points),
        },
        reason:
          rest === undefined
            ? `${on} has no point ${id} for the ${side} foot`
            : `the ${side} foot rests on nothing of ${on} when the ride begins`,
        fix: "name one of the support's points, and sit with that foot on its rest first",
      });
    if (placeFeet === true) {
      placed.push(placeRideFeetPlacedRideFoot(context, support, side, id, rest));
      continue;
    }
    const held: IPlaceRideFeetRetained | undefined = placeRideFeetRetain({
      entry: context.entry,
      foot: context.entry.feet[side],
      goal,
      support,
      side,
      id,
      start: context.offset,
    });
    if (held !== undefined) {
      retained.push(held);
      continue;
    }
    const began: IAutoMovieVector3 | undefined = support.prop.point?.(id)?.(
      context.offset,
      support.state?.(context.offset) ?? {},
    )?.point;
    if (began === undefined) continue;
    // The ride keeps the foot where it entered on the part, so the ball
    // must already bear on it: within the bearing tolerance, as `admit`
    // holds a placed sole.
    const gap: number = AutoMovieEngineVector3.distance(
      enteringBall(context, side),
      began,
    );
    if (gap > HUMAN_FOOT_BEARING)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "feet",
        value: gap,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: HUMAN_FOOT_BEARING,
          unit: "m",
        },
        reason: `the ${side} foot's ball rests ${(1000 * gap).toFixed(1)} mm off ${id} of ${on} when the ride begins, and the ride would keep it there`,
        fix: "sit with the ball of that foot on its rest first, on a seat whose rests that leg reaches",
      });
    pedals.push({ side, id, began });
  }
  return { pedals, placed, retained };
}

/*
 * Resolve an explicitly acquired support to its live pedal or tread surface.
 */
function placeRideFeetPlacedRideFoot(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  support: IAutoMovieMotionHumanPropReader,
  side: AutoMovieHumanSide,
  id: string,
  rest: IAutoMovieMotionHumanProp.IPointsEntry,
): IPlaceRideFeetRideFoot {
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    context.body,
    side,
    "ball",
  )();
  const surface: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean => item.id === id,
    );
  if (
    surface === undefined ||
    !["pedal", "bar", "stirrup", "surface"].includes(surface.kind)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "feet",
      value: id,
      feasible: null,
      reason: id + " is not a material foot support",
      fix: "name a pedal, tread, stirrup or bearing surface",
    });
  const pointAt:
    | ReturnType<NonNullable<typeof support.prop.point>>
    | undefined = support.prop.point?.(id);
  return {
    side,
    id,
    contact,
    at(t: number): IAutoMovieMotionHumanProp.IPlacedPoint {
      const point: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
        pointAt?.(t, support.state?.(t) ?? {});
      if (point !== undefined) return point;
      const frame: IAutoMovieRigidTransform = support.frame(t);
      return {
        point: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, rest.point),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          rest.normal,
        ),
      };
    },
  };
}

/*
 * The ball of a foot as the ride's entry displays it, world metres.
 */
function enteringBall(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    context.body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"];
  const bone: IAutoMovieResolvedBone = preparePoseBones(context.body, [socket.bone])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[socket.bone]]!;
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
  );
}
