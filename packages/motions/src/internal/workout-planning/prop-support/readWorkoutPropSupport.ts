import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWorkoutSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { WorkoutSupportContext } from "./WorkoutSupportContext";

/**
 * Read the entry support point, frame, and affordance.
 *
 * The point is a fresh world-metre value. The frame and primary affordance
 * are borrowed. Check the primary affordance before an optional second one.
 */
export function readWorkoutPropSupport(
  context: Pick<IAutoMovieMotionHumanActionContext, WorkoutSupportContext>,
  on: IAutoMovieMotionHumanWorkoutSupport.IAtOn,
): IPlacedResult {
  const read: IAutoMovieMotionHumanPropReader = context.prop(on.prop);
  const affordances: readonly IAutoMovieAffordance[] =
    read.prop.affordances ?? [];
  const frame: ReturnType<IAutoMovieMotionHumanPropReader["frame"]> =
    read.frame(context.offset);
  function find(id: string): IAutoMovieAffordance {
    const found: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "on",
        value: id,
        reason: `the prop ${on.prop} has no affordance ${id}; it has ${affordances.map((a: IAutoMovieAffordance): string => a.id).join(", ")}`,
        fix: "name one of the prop's own affordances",
      });
    return found;
  }
  function point(affordance: IAutoMovieAffordance): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        affordance.frame.translation,
      ),
    );
  }
  const single: boolean = on.other === undefined;
  const affordance: IAutoMovieAffordance = find(on.affordance);
  const first: IAutoMovieVector3 = point(affordance);

  // Two affordances, as a dip station's two bars, bear at their middle.
  return {
    point: single
      ? first
      : AutoMovieEngineVector3.prepareLerp(first, point(find(on.other!)))(0.5),
    frame,
    affordance,
  };
}

/**
 * The record of `IPlacedResult`'s site.
 */
type IPlacedResult = {
  point: IAutoMovieVector3;
  frame: ReturnType<IAutoMovieMotionHumanPropReader["frame"]>;
  affordance: IAutoMovieAffordance;
};
