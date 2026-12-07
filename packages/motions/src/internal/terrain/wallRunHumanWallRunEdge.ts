import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The middle of a wall's top front edge, world metres.
 */
export function wallRunHumanWallRunEdge(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  id: string,
): IAutoMovieVector3 {
  if (
    context
      .prop(subject)
      .prop.affordances?.some(
        (item: IAutoMovieAffordance): boolean => item.id === id,
      ) !== true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "top",
      value: id,
      reason: `${subject} has no top ${id}`,
      fix: "stage the performer against a fixed wall within reach",
    });
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: subject, site: id },
  })(0).position;
}
