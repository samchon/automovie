import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IProjectedMotionInterval } from "./IProjectedMotionInterval";

/** Show the spatial witness only where its instant belongs to the requested sample. */
export function appendProjectedIntervals(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  intervals: readonly IProjectedMotionInterval[],
  filmTime: number,
  frame: number,
  window: IAutoMovieInspectionDiagnostics.IInterval | undefined,
  exact: boolean,
): void {
  for (
    const { finding, summary, firstFrame, endFrame, witnessFrame } of
    intervals
  ) {
    const span: IAutoMovieInspectionDiagnostics.IInterval = finding.witness.interval!;
    if (
      window !== undefined
        ? span.end < window.start || span.start >= window.end
        : exact
          ? filmTime < span.start || filmTime > span.end
          : frame < firstFrame || frame > endFrame
    ) continue;
    const second: number | undefined = finding.witness.time?.filmTime;
    const witnessHere: boolean =
      second === undefined ||
      (window !== undefined
        ? second >= window.start && second < window.end
        : exact
          ? second === filmTime
          : witnessFrame === frame);
    findings.push(witnessHere ? finding : summary);
  }
}
