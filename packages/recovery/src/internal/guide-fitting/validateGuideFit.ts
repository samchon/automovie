import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryResult,
} from "../contracts";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { measureGuideCuts } from "./measureGuideCuts";
import { validateGuideHeldOut } from "./validateGuideHeldOut";

/** Revalidate an editable guide model against reserved cuts without refitting. */
export function validateGuideFit(
  fit: AutoMovieRecoveryGuideFitting.IFit,
  heldOut: readonly AutoMovieRecoveryGuideFitting.ISection[],
  toleranceMm: number,
): IAutoMovieRecoveryResult<AutoMovieRecoveryGuideFitting.IValidation> {
  const operator: string = "radial-guide-validation/1";
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const validTolerance: boolean = toleranceMm > 0;
  if (!validTolerance)
    errors.push(recoveryAdmissionFinding("$input.toleranceMm", toleranceMm, "Positive millimetres.",
      "The validation tolerance must be positive.", "Specify the allowed radial error."));
  const stations: readonly number[] = fit.trainingStationsMm;
  const ordered: boolean = stations.length >= 2 &&
    stations.every((h: number, i: number): boolean => Math.abs(h) < Infinity &&
      (i === 0 || (h > stations[i - 1]! && h - stations[0]! < Infinity)));
  if (!ordered)
    errors.push(recoveryAdmissionFinding("$fit.trainingStationsMm", stations, "Increasing training stations.",
      "The training station snapshot is incomplete or unordered.", "Restore the original training stations."));
  const admitted = validateGuideHeldOut(heldOut, fit.trainingStationsMm, "$input.heldOut");
  errors.push(...admitted.errors);
  if (errors.length) return interruptedRecovery(operator, { success: false, value: null, errors });
  const measured = measureGuideCuts(fit.model, admitted.rows, toleranceMm, "$input.heldOut");
  const value: AutoMovieRecoveryGuideFitting.IValidation = {
    errorsMm: measured.errorsMm,
    errorMm: measured.errorMm,
  };
  return completeRecovery(operator, measured.findings.length ? "partial" : "complete", value, [], measured.findings);
}
