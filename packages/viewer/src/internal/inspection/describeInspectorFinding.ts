import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { describeInspectorTime } from "./describeInspectorTime";

/**
 * Display the named parts and the checker-owned measurements of one finding.
 */
export function describeInspectorFinding(
  observation: IAutoMovieInspectionDiagnostics.IObservation,
): string {
  const { finding, time } = observation;
  const paths: string = finding.paths.join(" / ");
  const measures: string[] = (finding.witness.measurements ?? []).map(
    (entry: IAutoMovieInspectionDiagnostics.IMeasurement): string =>
      `${entry.name} ${entry.value} ${entry.unit}`,
  );
  return [
    `${describeInspectorTime(time)} · ${finding.message}`,
    ...(paths === "" ? [] : [paths]),
    ...measures,
  ].join(" · ");
}
