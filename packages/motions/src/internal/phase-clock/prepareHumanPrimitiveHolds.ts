import type { IAutoMovieMotionHumanPrimitive } from "@automovie/interface";

/**
 * Whether a primitive's window holds a second of an action: the last instant of
 * the action belongs to the windows that end with it, and a window of no length
 * is its instant.
 *
 * @param window The primitive's window, action seconds.
 * @param duration The action's length, seconds.
 * @returns Whether the window holds a second.
 */
export function prepareHumanPrimitiveHolds(
  window: Pick<IAutoMovieMotionHumanPrimitive, "start" | "end">,
  duration: number,
): (t: number) => boolean {
  const start: number = window.start;
  const end: number = window.end;
  if (end >= duration) return (t: number): boolean => start <= t;
  if (end <= start) return (t: number): boolean => t === start;
  return (t: number): boolean => start <= t && t < end;
}
