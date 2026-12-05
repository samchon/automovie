import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IHumanLungeChangeTimeline } from "./IHumanLungeChangeTimeline";

/**
 * How far a hand's fingers have closed on the line at a second.
 * Parameter timeline: The hands' timeline.
 * Parameter side: The hand.
 * Returns: The weight at a second since the action's start, 0 open to 1
 * closed.
 */
export function prepareHumanLungeChangeClosing(
  timeline: IHumanLungeChangeTimeline,
  side: AutoMovieHumanSide,
): (t: number) => number {
  const { line, change, transition, duration } = timeline;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(
      Math.min(
        1,
        side === line ? t / transition : 1,
        (side === line) === (change === undefined)
          ? (duration - t) / transition
          : 1,
      ),
    );
}
