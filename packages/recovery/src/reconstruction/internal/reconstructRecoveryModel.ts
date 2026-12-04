import type {
  IAutoMovieReconstructRecovery,
  IAutoMovieRecoveryDomainLedger,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryReconstructedModel,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoveryTensorFamiliesInput,
} from "@automovie/interface";

import { AutoMovieRecoveryCurveConversion } from "../../curves/AutoMovieRecoveryCurveConversion";
import type { IRecoveryCancellation } from "../../internal/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../../internal/pollRecoveryCancellation";
import { AutoMovieRecoveryReconstruction } from "../AutoMovieRecoveryReconstruction";
import { reconstructRecovery } from "./reconstructRecovery";

/*
 * Reconstruct saved cubic and domain coefficients without access to source
 * geometry. Hermite input is converted to the same Bernstein engine
 * coefficients using its saved phase widths; finite arithmetic may round
 * handles. The legacy operator is explicit so another triangulator is not
 * substituted during package migration. Local unsupported incidence remains a
 * partial usable result; strip quality diagnostics do not discard finite
 * geometry or certify smoothness.
 */
export function reconstructRecoveryModel(
  input: IAutoMovieReconstructRecovery.IModelInput,
  options: IAutoMovieRecoveryOptions = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryReconstructedModel> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] =
    "legacy-contour-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before reconstruction"],
      };
    if (input.loft.intervals === undefined)
      return {
        operator,
        success: false,
        type: "refused",
        diagnostics: [
          "A saved cubic bundle with explicit interval incidence is required",
        ],
      };

    const canonical: IAutoMovieRecoveryTensorFamiliesInput =
      AutoMovieRecoveryCurveConversion.convertBundle(input, "bezier");
    options.onProgress?.("reconstruction", 0, 1);
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before reconstruction"],
      };
    const value: IAutoMovieRecoveryReconstruction = reconstructRecovery(
      canonical,
      { observeWork: options.observeWork },
    );
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before publication"],
      };
    options.onProgress?.("reconstruction", 1, 1);
    if (pollRecoveryCancellation(cancellation))
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before publication"],
      };
    const membership: IAutoMovieRecoveryDomainLedger = AutoMovieRecoveryReconstruction.describeDomains(
      canonical,
      value,
    );
    const diagnostics: string[] = [
      ...value.diagnostics,
      ...membership.diagnostics,
    ];
    const omitted: boolean =
      input.topologyGaps.length > 0 ||
      input.unconsumedEvents.length > 0 ||
      canonical.reports.some(
        (report: (typeof canonical.reports)[number]): boolean =>
          report.open.length > 0 || report.isolatedContactsMm.length > 0,
      );
    const complete: boolean | undefined = input.coverage?.complete;
    const partial: boolean =
      complete === false ||
      omitted ||
      membership.diagnostics.length > 0 ||
      membership.unattributed.length > 0 ||
      membership.members.some(
        (member: IAutoMovieRecoveryDomainLedger["members"][number]): boolean =>
          member.admitted !== true,
      ) ||
      value.unresolved.length > 0 ||
      value.tensorReports.some(
        (report: (typeof value.tensorReports)[number]): boolean =>
          !report.complete,
      ) ||
      value.analyticReports.some(
        (report: (typeof value.analyticReports)[number]): boolean =>
          !report.admitted ||
          !report.complete ||
          !report.observationComplete ||
          report.unrepresentedDomains.length > 0,
      );
    return {
      operator,
      success: true,
      type: partial ? "partial" : "complete",
      value: { ...value, membership },
      diagnostics,
    };
  } catch (failure: unknown) {
    return {
      operator,
      success: false,
      type: cancellation.requested ? "cancelled" : "failed",
      diagnostics: [
        failure instanceof Error ? failure.message : String(failure),
      ],
    };
  }
}
