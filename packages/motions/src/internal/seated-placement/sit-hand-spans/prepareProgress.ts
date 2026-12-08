import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

/**
 * Prepare a hand's reach, which reads its progress. A hand that already meets
 * its support at departure is resting from that second onward.
 * Parameter span: The start of the reach and the time the hand is in place.
 * Returns: The completed share of the reach by the time since the sit starts.
 */
export function prepareProgress(
  span: Pick<IAutoMovieMotionHumanArmPlanned.ISpan, "start" | "ready">,
): (t: number) => number {
  const { start, ready } = span;
  if (ready === start) return (t: number): number => (t < ready ? 0 : 1);
  const duration: number = ready - start;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => share((t - start) / duration);
}
