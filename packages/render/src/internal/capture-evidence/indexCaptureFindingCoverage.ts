import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";
import { createTupleMap } from "../inspection-identity/createTupleMap";

/**
 * Index relevant coverage once in the audit's first-observation order. Keep the
 * reducer's original endpoints as independently observed sample clocks.
 *
 * @param obligations The scope, check and key of each asked obligation.
 * @returns The ranges of every asked obligation, empty where none was observed.
 */
export function indexCaptureFindingCoverage(
  audit: IAutoMovieInspectionDiagnostics.IAudit,
  obligations: readonly ITupleMap.Key[],
): ITupleMap<IAutoMovieInspectionDiagnostics.ICoverageRange[]> {
  const indexed: ITupleMap<IAutoMovieInspectionDiagnostics.ICoverageRange[]> =
    createTupleMap();
  if (obligations.length === 0) return indexed;
  for (const obligation of obligations) indexed.set(obligation, []);
  for (const range of audit.coverage)
    indexed
      .get([range.scope, range.coverage.check, range.coverage.key])
      ?.push(range);
  return indexed;
}
