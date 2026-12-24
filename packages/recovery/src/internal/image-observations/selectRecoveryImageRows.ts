import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageChartPreparation,
  IAutoMovieRecoveryImageObservation,
} from "@automovie/interface";

import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";

/**
 * Keep the rows of one view that ascend and lie on its pixel grid. A row with
 * several runs and a gap between rows stay, read by their outer edges. Each kind
 * of fault gives one finding, at its first row.
 */
export function selectRecoveryImageRows(
  rows: IAutoMovieRecoveryImageObservation["views"][number]["rows"],
  chart: IAutoMovieRecoveryImageChartPreparation.IResult,
  path: string,
  findings: IAutoMovieRecoveryError.IAdmission[],
): IAutoMovieRecoveryImageObservation["views"][number]["rows"] {
  type Row = (typeof rows)[number];
  const kept: Row[] = [];
  const faults: Map<"order" | "grid" | "runs" | "gap", { finding: IAutoMovieRecoveryError.IAdmission; count: number }> = new Map();
  function record(
    kind: "order" | "grid" | "runs" | "gap",
    finding: () => IAutoMovieRecoveryError.IAdmission,
  ): void {
    const known: { count: number } | undefined = faults.get(kind);
    if (known === undefined) faults.set(kind, { finding: finding(), count: 1 });
    else known.count++;
  }
  for (const [index, row] of rows.entries()) {
    const address: string = `${path}.rows[${index}]`;
    const previous: Row | undefined = kept.at(-1);
    const alone: ReturnType<typeof chart.checkRow> = chart.checkRow(
      row,
      undefined,
      index,
    );
    if (alone !== null) {
      record(
        "grid",
        (): IAutoMovieRecoveryError.IAdmission => alone.errors[0]!,
      );
      continue;
    }
    if (previous !== undefined && previous.yMm >= row.yMm) {
      record("order", (): IAutoMovieRecoveryError.IAdmission =>
        recoveryAdmissionFinding(
          address,
          row,
          "Support rows in increasing height.",
          "invalid-observation: ordered, positive-width support rows required",
          "List every occupied pixel row once, from the lowest to the highest.",
        ),
      );
      continue;
    }
    if (row.runs !== 1)
      record("runs", (): IAutoMovieRecoveryError.IAdmission => recoveryAdmissionFinding(
        address,
        row,
        "One solid run of foreground in every row.",
        "several-sections: a loft has one solid section at every height, and the row has holes or separate parts; its outer edges are used",
        "Use the outlines of a subject with holes or separate parts.",
      ));
    if (previous !== undefined && chart.checkRow(row, previous, index) !== null)
      record("gap", (): IAutoMovieRecoveryError.IAdmission => recoveryAdmissionFinding(
        address,
        row,
        "Rows that follow each other and touch.",
        "disconnected-rows: the row does not touch the one below, and the surface runs straight between them",
        "Use the outlines of a subject with separate parts, or supply the missing rows.",
      ));
    kept.push(row);
  }
  for (const [kind, { finding, count }] of faults)
    findings.push({
      ...finding,
      reason: kind === "grid" || kind === "order"
        ? `${finding.reason}; ${count} of ${rows.length} rows left out`
        : `${finding.reason}; ${count} of ${rows.length} rows`,
    });
  return kept;
}
