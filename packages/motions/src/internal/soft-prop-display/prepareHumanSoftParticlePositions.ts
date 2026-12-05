import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import { interpolateHumanSoftCoordinate } from "./interpolateHumanSoftCoordinate";
import { prepareHumanSoftTrajectorySample } from "./prepareHumanSoftTrajectorySample";
import { readSolvedHumanSoftProp } from "./readSolvedHumanSoftProp";

/** Sample the prepared trajectory by film time, interpolating ordered particle positions. */
export function prepareHumanSoftParticlePositions(
  state: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): (t: number) => number[] {
  return prepareHumanSoftTrajectorySample(
    readSolvedHumanSoftProp(state, subject),
    (a, b, share): number[] =>
      Array.from(a, (value: number, index: number): number =>
        interpolateHumanSoftCoordinate(value, b[index]!, share),
      ),
  );
}
