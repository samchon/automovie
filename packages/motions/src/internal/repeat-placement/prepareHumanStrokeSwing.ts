import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * The out-and-back weight at a ratio of a cycle: out by the minimum-jerk share
 * over the first half, back by it over the second, at rest at both ends and at
 * the turn.
 * Returns: The reader of the weight from the ratio.
 */
export function prepareHumanStrokeSwing(): (ratio: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number): number =>
    ratio < 0.5 ? share(2 * ratio) : share(2 - 2 * ratio);
}
