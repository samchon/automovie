import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { humanReachEntityOf } from "./humanReachEntityOf";
import { humanReachPerforms } from "./humanReachPerforms";

/**
 * Whether a target lies on a performer, the acting one's own body included,
 * whose pose moves it on its own. The reach's recourse reads this to pass
 * over goals on the acting body, which the posture beneath them moves; a
 * goal's reading follows `tracked`.
 * Parameter context: The occurrence's context.
 * Parameter target: The target.
 * Returns: Whether it is live.
 */
export function humanReachTrajectoryLive(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): boolean {
  const entity: string | undefined = humanReachEntityOf(context, target);
  return (
    entity !== undefined &&
    (entity === context.subject || humanReachPerforms(context, entity))
  );
}
