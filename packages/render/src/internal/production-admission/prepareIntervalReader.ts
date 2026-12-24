import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IProjectedMotionInterval } from "./IProjectedMotionInterval";
import { appendProjectedIntervals } from "./appendProjectedIntervals";

/**
 * Prepare findings that hold over an interval of the film, and return what lists
 * those of one sample.
 *
 * A finding without a witness time stands at every sample of its interval. The point
 * of one with a time stands only at the sample that has it.
 *
 * @param findings Each with the interval of its witness.
 */
export function prepareIntervalReader(
  findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
  frameAt: (second: number) => number,
): (
  filmTime: number,
  window?: IAutoMovieInspectionDiagnostics.IInterval,
  exact?: boolean,
) => IAutoMovieInspectionDiagnostics.IFinding[] {
  const intervals: readonly IProjectedMotionInterval[] = findings.map(
    (finding): IProjectedMotionInterval => {
      const { point: _point, ...witness }: IAutoMovieInspectionDiagnostics.IWitness = finding.witness;
      const { start, end }: IAutoMovieInspectionDiagnostics.IInterval = witness.interval!;
      return {
        finding,
        summary: { ...finding, witness },
        firstFrame: frameAt(start),
        endFrame: frameAt(end),
        witnessFrame: witness.time && frameAt(witness.time.filmTime),
      };
    },
  );
  return (filmTime, window, exact = false) => {
    const shown: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    appendProjectedIntervals(
      shown,
      intervals,
      filmTime,
      frameAt(filmTime),
      window,
      exact,
    );
    return shown;
  };
}
