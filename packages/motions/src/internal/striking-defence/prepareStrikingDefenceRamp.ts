import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/** Read the staged posture's rising weight over an interval. */
export function prepareStrikingDefenceRamp(
  start: number,
  length: number,
): (t: number) => number {
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => share((t - start) / length);
}
