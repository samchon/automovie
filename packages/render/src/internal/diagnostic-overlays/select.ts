import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { COLOR } from "./COLOR";
import type { ICreateInspectionDiagnosticOverlayWitness } from "./ICreateInspectionDiagnosticOverlayWitness";
import { POSSIBLE_COLOR } from "./POSSIBLE_COLOR";

/**
 * Give the current sample's located error and warning witnesses their colours.
 */
export function select(
  diagnostics: IAutoMovieInspectionDiagnostics | undefined,
): ICreateInspectionDiagnosticOverlayWitness[] {
  const out: ICreateInspectionDiagnosticOverlayWitness[] = [];
  if (diagnostics === undefined) return out;
  for (const finding of diagnostics.findings) {
    const { point, time } = finding.witness;
    if (
      point === undefined ||
      (time !== undefined &&
        time.filmTime !== diagnostics.time.filmTime &&
        finding.check !== "motion-refusal" &&
        finding.check !== "acting-rhythm")
    )
      continue;
    out.push({
      point,
      color:
        finding.category === "error" && finding.confidence === "confirmed"
          ? COLOR
          : POSSIBLE_COLOR,
      ...(finding.category === "warning" && { warning: true }),
    });
  }
  return out;
}
