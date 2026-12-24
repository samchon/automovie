import {
  AutoMovieGeometryConvexSupportLoft,
  AutoMovieGeometrySupportSectionOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieConvexSupportLoft,
  IAutoMovieCreateSupportSectionQuery,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageProfileSample,
  IAutoMovieRecoveryImageSource,
  IAutoMovieRecoveryImageSupportsPreparation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoveryScalarProfilesFitting,
  IAutoMovieRecoverySupportFit,
  IAutoMovieRecoverySupportFitPolicy,
} from "@automovie/interface";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import type { IRecoveryImageViewSelection } from "../image-observations/IRecoveryImageViewSelection";
import {
  measureRecoveryImageSupports,
} from "../image-observations/measureRecoveryImageSupports";
import {
  selectRecoveryImageViews,
} from "../image-observations/selectRecoveryImageViews";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { recoveryGeometryFinding } from "../operation-results/recoveryGeometryFinding";
import { fitRecoveryScalarProfiles } from "../profile-fitting/fitRecoveryScalarProfiles";
import { raiseRecoveryProfileSamples } from "../profile-fitting/raiseRecoveryProfileSamples";
import { measureRecoverySupportCandidate } from "./measureRecoverySupportCandidate";

/**
 * Fit compact continuous support profiles from supplied-camera image envelopes.
 * Every view supplies two oriented inequalities, not a corresponding material
 * contour. Increasing common cubic spaces are tried in order until both offset
 * fits and the implied polygon's supports meet every common-domain observation.
 * When none does, the closest one is returned with its residual as a finding.
 * Engine admission qualifies feasible active-boundary changes before transfer.
 * The finite-view section hull cannot identify hidden concavity or interior.
 * Segmentation/calibration uncertainty prevents a certified true enclosure.
 * Views and rows that cannot be used are left out and named.
 */
export function fitRecoveryImageSupportLoft(
  given: IAutoMovieRecoveryImageObservation,
  policy: IAutoMovieRecoverySupportFitPolicy,
  options: IAutoMovieRecoveryOptions = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoverySupportFit> {
  const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
    "image-support-loft-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  const findings: IAutoMovieRecoveryError[] = [];
  function stop(
    type: "cancelled" | "failed" | "refused",
    errors: readonly IAutoMovieRecoveryError[],
  ): IAutoMovieRecoveryResult<IAutoMovieRecoverySupportFit> {
    return {
      success: false,
      value: null,
      operator,
      type,
      errors: [...findings, ...errors],
    };
  }
  let callback: boolean = false;
  try {
    if (pollRecoveryCancellation(cancellation))
      return stop("cancelled", [recoveryFinding(operator, "cancelled", "Cancelled before support fitting")]);

    if (
      policy.maxViews < 1 ||
      policy.maxRows < 1 ||
      policy.maxSpans < 1 ||
      policy.maximumResidualPx <= 0 ||
      policy.minimumSplineRatio <= 0 ||
      policy.minimumSplineRatio >= 1 ||
      !AutoMovieGeometryConvexSupportLoft.isValidControls(policy.generation)
    )
      throw new Error(
        "invalid-support-fit: explicit family, residual/rank and generation budgets required",
      );
    const selected: IRecoveryImageViewSelection = selectRecoveryImageViews(
      given,
    );
    findings.push(...selected.findings);
    const observation: IAutoMovieRecoveryImageObservation = selected.observation;
    const admitted: ReturnType<typeof measureRecoveryImageSupports> =
      measureRecoveryImageSupports(observation, policy);
    if (!admitted.success) return stop("refused", admitted.errors);
    const prepared: IAutoMovieRecoveryImageSupportsPreparation.IResult = admitted.value;
    if (2 * observation.views.length > policy.generation.maxPlanes)
      throw new Error(
        "support-plane-budget-exhausted: every view retains both oriented supports",
      );
    const normals: [number, number][] = [
      ...prepared.directions.map(({ c, s }): [number, number] => [c, s]),
      ...prepared.directions.map(({ c, s }): [number, number] => [-c, -s]),
    ];
    const planes: IAutoMovieConvexSupportLoft["planes"] = normals.map(
      (normal: [number, number], i: number) => ({ id: `support.${i}`, normal }),
    );
    const query: IAutoMovieCreateSupportSectionQuery.Query =
      AutoMovieGeometrySupportSectionOperations.createSupportSectionQuery({
        normals,
        minimumDirectionSine: policy.generation.minimumDirectionSine,
      });
    const pitches: number[] = observation.views.map(
      ({ camera }): number => camera.pixelPitchMm,
    );
    const samples: IAutoMovieRecoveryImageProfileSample[] = prepared.stations.map(
      (yMm: number, row: number): IAutoMovieRecoveryImageProfileSample => ({
        yMm,
        values: [
          ...prepared.supports.map((view): number => view[row]!.upperMm),
          ...prepared.supports.map((view): number => -view[row]!.lowerMm),
        ],
      }),
    );
    if (samples.length < 4) {
      const short: IAutoMovieRecoveryError = recoveryAdmissionFinding(
        "$input.views",
        { heightsMm: prepared.stations },
        "At least 4 common heights.",
        samples.length < 2
          ? `insufficient-heights: a loft runs between two heights, and the views give ${samples.length}`
          : `insufficient-heights: the views share ${samples.length} common heights, and one cubic span needs 4; the profile through them is a ${samples.length === 2 ? "line" : "parabola"}`,
        "Supply views that share more pixel rows.",
      );
      if (samples.length < 2) return stop("refused", [short]);
      findings.push(short);
    }
    const fitted: IAutoMovieRecoveryImageProfileSample[] = raiseRecoveryProfileSamples(
      samples,
    );
    let best: {
      loft: IAutoMovieConvexSupportLoft;
      spans: number;
      residual: number;
      rankRatio: number;
    } | null = null;
    let sectionless: IAutoMovieRecoveryError[] = [];
    let cancelled: boolean = false;
    for (
      let spans: number = 1;
      spans <= policy.maxSpans && spans + 3 <= fitted.length;
      spans++
    ) {
      if (pollRecoveryCancellation(cancellation)) {
        cancelled = true;
        break;
      }
      let fit: IAutoMovieRecoveryScalarProfilesFitting.IResult;
      try {
        fit =
          fitRecoveryScalarProfiles(fitted, spans, policy.minimumSplineRatio);
      } catch (failure: unknown) {
        // The rows no longer determine this many spans; an earlier fit stands.
        if (best !== null && readRecoverySolverRefusal(failure) !== null) break;
        throw failure;
      }
      const loft: IAutoMovieConvexSupportLoft = {
        planes,
        spans: fit.spans.map(
          (
            { interval, profiles },
          ): IAutoMovieConvexSupportLoft["spans"][number] => ({
            interval: { lowerY: interval[0], upperY: interval[1] },
            offsets: profiles,
          }),
        ),
      };
      const measured: ReturnType<typeof measureRecoverySupportCandidate> =
        measureRecoverySupportCandidate(
          loft,
          samples,
          pitches,
          query,
          Math.max(policy.maximumResidualPx, best?.residual ?? Infinity),
        );
      if (!measured.success) {
        // More spans can follow the supports without closing a section.
        if (sectionless.length === 0)
          sectionless = [
            ...measured.errors.map(recoveryGeometryFinding),
            ...(measured.warnings?.map(recoveryGeometryFinding) ?? []),
          ];
      } else if (best === null || measured.value < best.residual)
        best =
          { loft, spans, residual: measured.value, rankRatio: fit.rankRatio };
      callback = true;
      options.onProgress?.("support-profile-candidate", spans, policy.maxSpans);
      callback = false;
      if (best !== null && best.residual <= policy.maximumResidualPx) break;
    }
    if (best === null) {
      if (cancelled)
        return stop("cancelled", [recoveryFinding(operator, "cancelled", "Cancelled between support candidates")]);
      return interruptedRecovery(operator, {
        success: false,
        value: null,
        errors: [...findings, ...sectionless],
      });
    }
    if (best.residual > policy.maximumResidualPx)
      findings.push(recoveryAdmissionFinding(
        "$input.policy.maximumResidualPx",
        { residualPx: best.residual, limitPx: policy.maximumResidualPx, spans: best.spans },
        "Supports that meet every silhouette within the stated residual.",
        `support-fit-budget-exhausted: the closest profile, with ${best.spans} spans, leaves an implied support residual of ${best.residual} px over ${policy.maximumResidualPx} px`,
        "Allow more spans or state the residual that the pictures support.",
      ));
    const realized: ReturnType<typeof AutoMovieGeometryConvexSupportLoft.realize> =
      AutoMovieGeometryConvexSupportLoft.realize({
        ...policy.generation,
        loft: best.loft,
        topologyDomain: `support-fit:${observation.objectId}`,
      });
    const warnings: IAutoMovieRecoveryError[] = realized.warnings?.map(recoveryGeometryFinding) ??
      [];
    const errors: IAutoMovieRecoveryError[] = [
      ...findings,
      ...(realized.success ? [] : realized.errors.map(recoveryGeometryFinding)),
    ];
    const generated: (typeof realized)["value"] = realized.value;
    const value: IAutoMovieRecoverySupportFit | null = generated === null ? null : {
      recipe: {
        family: policy.family,
        objectId: observation.objectId,
        frame: observation.frame,
        loft: best.loft,
        dimensions: { widthScale: 1, depthScale: 1, heightScale: 1 },
        coverage: {
          lateralSurface: "inferred-finite-view-convex-support",
          endCaps: "unobserved",
          interior: "unobserved",
          hiddenConcavities: "unobserved",
          cameras: "supplied",
          enclosure: "not-certified",
        },
      },
      sources: observation.views.map(
        (
          view: (typeof observation.views)[number],
        ): IAutoMovieRecoveryImageSource => ({
          id: view.id,
          sha256: view.sourceSha256,
        }),
      ),
      maximumResidualPx: best.residual,
      splineRankRatio: best.rankRatio,
      counts: {
        rows: samples.length,
        spans: best.spans,
        freeScalars: normals.length * (best.spans + 3),
      },
      observedIntervalMm: [prepared.lower, prepared.upper],
      generation: {
        events: generated.events,
        intervals: generated.intervals,
        vertices: generated.mesh.positions.length / 3,
        maximumBoundaryDefectMeters: generated.maximumBoundaryDefectMeters,
      },
    };
    if (cancelled || pollRecoveryCancellation(cancellation))
      errors.unshift(...recoveryCancellation("support-fit-transfer").errors);
    if (value === null)
      return interruptedRecovery(operator, { success: false, value, errors, warnings });
    return completeRecovery(
      operator,
      "partial",
      value,
      [
        "Finite-view convex section approximation with supplied cameras and asserted rigidity; hidden concavity, caps and interior remain unobserved",
        "Common-domain interpolation and fitted supports are conditional on segmentation/calibration; true enclosure is not certified",
        "Boundary events and canonical incidence are binary64 numerical constructions, not interval certificates",
      ],
      [...errors, ...warnings],
    );
  } catch (failure: unknown) {
    const type: "cancelled" | "failed" | "refused" = cancellation.requested
      ? "cancelled"
      : cancellation.callback || callback
        ? "failed"
        : "refused";
    return stop(type, [
      recoveryFinding(
        operator,
        type,
        failure instanceof Error ? failure.message : String(failure),
      ),
    ]);
  }
}
