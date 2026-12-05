import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { RacketStanceWindow } from "./RacketStanceWindow";
import { prepareRacketStanceRatio } from "./prepareRacketStanceRatio";

/** Prepare a minimum-jerk share across a stance window. */
export function prepareRacketStanceEase(window: RacketStanceWindow): (t: number) => number {
  const ratio: (t: number) => number = prepareRacketStanceRatio(window);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => share(ratio(t));
}
