import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { captureFindingObligationKey } from "./captureFindingObligationKey";

/**
 * Index relevant coverage once in the audit's first-observation order. Keep the
 * reducer's original endpoints as independently observed sample clocks.
 */
export function indexCaptureFindingCoverage(
  audit: IAutoMovieInspectionDiagnostics.IAudit,
  obligations: ReadonlySet<string>,
): Map<string, IAutoMovieInspectionDiagnostics.ICoverageRange[]> {
  const indexed: Map<string, IAutoMovieInspectionDiagnostics.ICoverageRange[]> =
    new Map();
  if (obligations.size === 0) return indexed;
  for (const range of audit.coverage) {
    const key: string = captureFindingObligationKey(
      range.scope,
      range.coverage,
    );
    if (!obligations.has(key)) continue;
    const ranges: IAutoMovieInspectionDiagnostics.ICoverageRange[] | undefined =
      indexed.get(key);
    if (ranges === undefined) indexed.set(key, [range]);
    else ranges.push(range);
  }
  return indexed;
}
