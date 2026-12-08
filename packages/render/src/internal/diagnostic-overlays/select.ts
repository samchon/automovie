import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { COLOR } from "./COLOR";
import type { ICreateInspectionDiagnosticOverlayWitness } from "./ICreateInspectionDiagnosticOverlayWitness";
import { POSSIBLE_COLOR } from "./POSSIBLE_COLOR";

/**
 * The located error witnesses of the sample's own time, in finding order, with
 * their colours.
 */
export function select(
  diagnostics: IAutoMovieInspectionDiagnostics | undefined,
): ICreateInspectionDiagnosticOverlayWitness[] {
  const out: ICreateInspectionDiagnosticOverlayWitness[] = [];
  if (diagnostics === undefined) return out;
  for (const finding of diagnostics.findings) {
    const { point, time } = finding.witness;
    if (
      finding.category !== "error" ||
      point === undefined ||
      (time !== undefined && time.filmTime !== diagnostics.time.filmTime)
    )
      continue;
    out.push({
      point,
      color: finding.confidence === "confirmed" ? COLOR : POSSIBLE_COLOR,
    });
  }
  return out;
}
