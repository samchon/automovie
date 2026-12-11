import type {
  IAutoMovieConicApproximation,
  IAutoMovieRecoveryError,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";

import { recoveryFinding } from "../operation-results/recoveryFinding";

/** Retain fitted arcs or the attempted method and its refusal. */
export function recoveryConicResult(
  method: string,
  status: "complete" | "partial" | "refused",
  arcs: readonly [IAutoMovieRegisteredConicArc, ...IAutoMovieRegisteredConicArc[]] | undefined,
  queries: number,
  diagnostics: Iterable<string>,
): IAutoMovieConicApproximation.IResult {
  if (status === "refused" || arcs === undefined) {
    const errors: IAutoMovieRecoveryError[] = Array.from(
      diagnostics,
      (reason: string): IAutoMovieRecoveryError =>
        recoveryFinding(method, "conic-fit", reason),
    );
    if (errors.length === 0)
      errors.push(recoveryFinding(method, "conic-fit", "No admissible conic arcs were fitted."));
    return {
      success: false,
      value: { method, arcs: [], maximumSampleErrorMm: 0, certified: false, queries },
      errors,
    };
  }
  return {
    success: true,
    value: {
      method,
      type: status,
      arcs,
      maximumSampleErrorMm: arcs.reduce(
        (maximum: number, arc: IAutoMovieRegisteredConicArc): number =>
          Math.max(maximum, arc.maximumSampleErrorMm),
        0,
      ),
      certified: false,
      queries,
    },
    warnings: Array.from(
      diagnostics,
      (reason: string): IAutoMovieRecoveryError =>
        recoveryFinding(method, "coverage", reason),
    ),
  };
}
