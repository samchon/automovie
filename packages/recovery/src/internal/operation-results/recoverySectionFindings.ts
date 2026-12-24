import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySectionReport,
} from "@automovie/interface";

import { relocateRecoveryPath } from "./relocateRecoveryPath";

/** Address each finding at the section or saved report that supplied it. */
export function recoverySectionFindings(
  reports: readonly IAutoMovieRecoverySectionReport[],
  field: "reports" | "sections",
): IAutoMovieRecoveryError[] {
  return reports.flatMap(
    (
      report: IAutoMovieRecoverySectionReport,
      index: number,
    ): IAutoMovieRecoveryError[] =>
      (report.findings ?? []).map(
        (finding: IAutoMovieRecoveryError): IAutoMovieRecoveryError => ({
          ...finding,
          path: relocateRecoveryPath(finding.path, { $input: `$input.${field}[${index}]` }),
        }),
      ),
  );
}
