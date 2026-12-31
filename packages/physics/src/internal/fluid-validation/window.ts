import { AutoMovieGeometryValidationDiagnosticsOperations } from "@automovie/geometry";
import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Check nonnegative endpoints and strict end-after-start ordering; null
 * end is unbounded. Scalar checks append their own findings without mutating
 * the window or repeating ordering errors.
 */
export function window(
  out: IAutoMovieViolationCollector,
  path: string,
  start: number,
  end: number | null,
): void {
  AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
    start,
    `${path}.start`,
    0,
    Infinity,
    "activity start",
    out.items,
  );
  if (end === null) return;
  AutoMovieGeometryValidationDiagnosticsOperations.validateRange(
    end,
    `${path}.end`,
    0,
    Infinity,
    "activity end",
    out.items,
  );
  if (end <= start)
    out.push(
      "range",
      `${path}.end`,
      `activity end must be strictly after its start (${start}), but was ${end}`,
      end,
    );
}
