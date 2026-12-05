import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IHumanLungeChangeTimeline } from "./IHumanLungeChangeTimeline";

/**
 * Whether a hand's line window is open at a second.
 * Parameter timeline: The hands' timeline.
 * Parameter side: The hand.
 * Returns: Whether it holds the line at a second since the action's start.
 */
export function prepareHumanLungeChangeHolds(
  timeline: IHumanLungeChangeTimeline,
  side: AutoMovieHumanSide,
): (t: number) => boolean {
  const { line, change, transition, duration } = timeline;
  return (t: number): boolean =>
    side === line
      ? t >= transition &&
        (change === undefined
          ? t < duration - transition
          : t < change + 2 * transition)
      : change !== undefined &&
        t >= change + transition &&
        t < duration - transition;
}
