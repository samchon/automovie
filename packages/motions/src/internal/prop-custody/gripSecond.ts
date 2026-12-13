import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

/**
 * Place a grip on the action's event clock. Dividing an event second by
 * the duration and multiplying it back can move a transfer by one ulp.
 * Only an identical share identifies an event. Keep adjacent grips apart.
 */
export function gripSecond(
  motion: IAutoMovieMotionHumanPrepared,
  share: number,
): number {
  if (share === 0 || share === 1) return share * motion.end;
  for (const event of motion.events)
    if (event.time / motion.end === share) return event.time;
  return share * motion.end;
}
