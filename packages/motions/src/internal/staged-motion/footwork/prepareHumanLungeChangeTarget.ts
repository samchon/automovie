import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IHumanLungeChangeTimeline } from "./IHumanLungeChangeTimeline";
import type { IHumanLungeChangeTarget } from "./IHumanLungeChangeTarget";
import { HUMAN_LUNGE_CHANGE_GAP } from "./HUMAN_LUNGE_CHANGE_GAP";

/**
 * A hand's target at a second.
 * Parameter timeline: The hands' timeline.
 * Parameter side: The hand.
 * Returns: Its target at a second since the action's start.
 */
export function prepareHumanLungeChangeTarget(
  timeline: IHumanLungeChangeTimeline,
  side: AutoMovieHumanSide,
): (t: number) => IHumanLungeChangeTarget {
  const { change, transition } = timeline;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IHumanLungeChangeTarget => {
    function weight(start: number): number {
      return share(Math.max(0, Math.min(1, (t - start) / transition)));
    }
    if (side === timeline.line)
      return {
        line: change === undefined ? 1 : 1 - weight(change + 2 * transition),
        along: 0,
      };
    return change === undefined
      ? { line: 0, along: 0 }
      : { line: weight(change), along: HUMAN_LUNGE_CHANGE_GAP };
  };
}
