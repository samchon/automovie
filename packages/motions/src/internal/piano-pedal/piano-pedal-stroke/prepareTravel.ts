import { AutoMovieEngineKeyframeSearch, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanPianoPedal } from "@automovie/interface";

/**
 * The pedal's travel fraction at a second: 0 between strokes, 1 from a
 * stroke's `at` to its `release`, and a minimum-jerk share of the press and
 * of the release in between.
 */
export function prepareTravel(
  presses: readonly IAutoMovieMotionHumanPianoPedal.IPress[],
): (t: number) => number {
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      presses.length,
      (index: number): number => presses[index]!.end,
    );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    const press: IAutoMovieMotionHumanPianoPedal.IPress | undefined =
      presses[after(t)];
    if (press === undefined || t <= press.start) return 0;
    if (t >= press.time && t <= press.release) return 1;
    // Read the release from its remaining fraction to keep travel
    // nonnegative.
    const ratio: number =
      t < press.time
        ? (t - press.start) / (press.time - press.start)
        : (press.end - t) / (press.end - press.release);
    return Math.min(1, share(ratio));
  };
}
