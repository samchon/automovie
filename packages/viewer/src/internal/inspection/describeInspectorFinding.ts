import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { describeInspectorTime } from "./describeInspectorTime";
import { formatQuantity } from "./formatQuantity";

/**
 * Display the named parts and the checker-owned measurements of one finding.
 * An exact decimal its checker wrote as text stays as written.
 *
 * @param observation The finding and when it was observed.
 * @param fps The subject's frames per second, or null without a rate.
 */
export function describeInspectorFinding(
  observation: IAutoMovieInspectionDiagnostics.IObservation,
  fps: number | null,
): string {
  const { finding, time } = observation;
  const paths: string = finding.paths.join(" / ");
  const measures: string[] = (finding.witness.measurements ?? []).map(
    ({
      name,
      value,
      unit,
      resolution,
    }: IAutoMovieInspectionDiagnostics.IMeasurement): string =>
      `${name} ${typeof value === "string" ? `${value} ${unit}` : formatQuantity(value, { unit, resolution })}`,
  );
  return [
    `${describeInspectorTime(time, fps)} · ${finding.message}`,
    ...(paths === "" ? [] : [paths]),
    ...measures,
  ].join(" · ");
}
