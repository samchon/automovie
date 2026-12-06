import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import type { IHumanVerdictInspectionPacket as Packet } from "./IHumanVerdictInspectionPacket";
import { inspectHumanVerdictReportGroups } from "./inspectHumanVerdictReportGroups";

/** Place physical findings on the film clock before grouping them. */
export function inspectHumanVerdictReport(
  report: IAutoMovieMotionHumanVerdicts.IReport,
  performers: readonly IAutoMovieMotionHumanVerdicts.IPerformer[],
  start: number = 0,
): Packet {
  return inspectHumanVerdictReportGroups(
    start === 0
      ? report
      : {
          ...report,
          findings: report.findings.map(
            (
              finding: IAutoMovieMotionHumanVerdicts.IFinding,
            ): IAutoMovieMotionHumanVerdicts.IFinding =>
              finding.check === "timing"
                ? finding
                : { ...finding, time: finding.time - start },
          ),
        },
    performers,
  );
}
