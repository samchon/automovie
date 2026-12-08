import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFootOffset } from "../../../jump/prepareHumanFootOffset";
import type { IPlaceRideFeetRideFoot } from "../IPlaceRideFeetRideFoot";

/**
 * Resolve an explicitly acquired support to its live pedal or tread surface.
 */
export function placeRideFeetPlacedRideFoot(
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
