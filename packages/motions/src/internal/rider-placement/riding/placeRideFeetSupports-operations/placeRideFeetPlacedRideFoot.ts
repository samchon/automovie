import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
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
): IAutoMovieResult<IPlaceRideFeetRideFoot, IAutoMovieMotionError, null> {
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
    return refuseHumanMotion({
      kind: "affordance",
      axis: "feet",
      value: id,
      feasible: null,
      reason: id + " is not a material foot support",
      fix: "name a pedal, tread, stirrup or bearing surface",
    }, context.offset);
  const pointAt:
    | ReturnType<NonNullable<typeof support.prop.point>>
    | undefined = support.prop.point?.(id);
  const value: IPlaceRideFeetRideFoot = {
    side,
    id,
    contact,
    at(
      t: number,
      now?: IAutoMovieRigidTransform,
      state?: () => Readonly<Record<string, number>>,
    ): IAutoMovieMotionHumanProp.IPlacedPoint {
      const point: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
        pointAt?.(t, state?.() ?? support.state?.(t) ?? {});
      if (point !== undefined) return point;
      const frame: IAutoMovieRigidTransform = now ?? support.frame(t);
      return {
        point: AutoMovieCoreVector3.add(
          frame.position,
          AutoMovieCoreQuaternion.rotateVector(frame.rotation, rest.point),
        ),
        normal: AutoMovieCoreQuaternion.rotateVector(
          frame.rotation,
          rest.normal,
        ),
      };
    },
  };
  return { success: true, value };
}
