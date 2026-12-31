import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type { IAutoMovieRecoveryError } from "../contracts";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import type { IGuideRow } from "./IGuideRow";
import { polarRow } from "./polarRow";

/** Admit reserved cuts against the complete training station snapshot. */
export function validateGuideHeldOut(
  heldOut: readonly AutoMovieRecoveryGuideFitting.ISection[],
  trainingStationsMm: readonly number[],
  pathPrefix: string,
): { rows: IGuideRow[]; errors: IAutoMovieRecoveryError.IAdmission[] } {
  const rows: IGuideRow[] = [];
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  if (heldOut.length === 0) return { rows, errors };
  const low: number = trainingStationsMm[0]!;
  const high: number = trainingStationsMm[trainingStationsMm.length - 1]!;
  for (const [i, section] of heldOut.entries()) {
    const path: string = `${pathPrefix}[${i}]`;
    // A translated pair of stations can span more than the binary64 range.
    if (i > 0 && (section.stationMm <= heldOut[i - 1]!.stationMm ||
      section.stationMm - heldOut[0]!.stationMm === Infinity))
      errors.push(recoveryAdmissionFinding(path + ".stationMm", section.stationMm, "Increasing stations.",
        "The held-out station interval is reversed, repeated or overflows.", "Use ordered local coordinates."));
    else if (section.stationMm < low || section.stationMm > high)
      errors.push(recoveryAdmissionFinding(path + ".stationMm", section.stationMm,
        "A station inside the fitted band.", "A held-out cut lies outside the training station interval.",
        "Reserve a cut inside the training band."));
    else if (trainingStationsMm.includes(section.stationMm))
      errors.push(recoveryAdmissionFinding(path + ".stationMm", section.stationMm,
        "A station not used to choose the guide model.", "A held-out cut repeats a training station.",
        "Reserve an independent station."));
    const row: IGuideRow | null = polarRow(section);
    if (row === null)
      errors.push(recoveryAdmissionFinding(path + (section.closed ? ".pointsMm" : ".closed"),
        section.closed ? section.pointsMm.length : false, "A closed loop strictly star-shaped about the axis.",
        "The held-out boundary does not define a single positive radius in each direction.",
        "Reserve a continuous band with a common interior axis."));
    else rows.push(row);
  }
  return { rows, errors };
}
