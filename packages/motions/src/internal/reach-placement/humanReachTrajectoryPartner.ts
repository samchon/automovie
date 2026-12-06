import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { humanReachEntityOf } from "./humanReachEntityOf";
import { humanReachPerforms } from "./humanReachPerforms";

/**
 * The other performer a target reads, whose reaction delay applies, or none.
 * Parameter context: The occurrence's context.
 * Parameter target: The target.
 * Returns: The performer's id, or none.
 */
export function humanReachTrajectoryPartner(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): string | undefined {
  const entity: string | undefined = humanReachEntityOf(context, target);
  return entity !== undefined &&
    entity !== context.subject &&
    humanReachPerforms(context, entity)
    ? entity
    : undefined;
}
