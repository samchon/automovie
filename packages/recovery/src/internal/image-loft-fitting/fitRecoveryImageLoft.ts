import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieEllipticLoft,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageDirectionSolverCreation,
  IAutoMovieRecoveryImageFit,
  IAutoMovieRecoveryImageFitPolicy,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageProfileSample,
  IAutoMovieRecoveryImageProfilesFitting,
  IAutoMovieRecoveryImageSource,
  IAutoMovieRecoveryImageSupportsPreparation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "../contracts";

import {
  createRecoveryImageDirectionSolver,
} from "../camera-calibration/createRecoveryImageDirectionSolver";
import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import type { IRecoveryImageViewSelection } from "../image-observations/IRecoveryImageViewSelection";
import {
  measureRecoveryImageSupports,
} from "../image-observations/measureRecoveryImageSupports";
import {
  selectRecoveryImageViews,
} from "../image-observations/selectRecoveryImageViews";
import { completeRecovery } from "../operation-results/completeRecovery";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { RecoveryExtentRefusal } from "../profile-fitting/RecoveryExtentRefusal";
import { fitRecoveryImageProfiles } from "../profile-fitting/fitRecoveryImageProfiles";
import { raiseRecoveryProfileSamples } from "../profile-fitting/raiseRecoveryProfileSamples";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";

/**
 * Infer aligned elliptical sections from calibrated horizontal silhouette
 * supports. At each common physical Y, midpoint = cos(a) centreX + sin(a)
 * centreZ and halfWidth squared = cos(a) squared radiusX squared + sin(a)
 * squared radiusZ squared. These are support-function constraints; matching the
 * left or right contour across views as a material point would be incorrect.
 * Two distinct squared support directions determine an ellipse, and a third one
 * checks the family. Passed checks remain conditional on the stated ellipse
 * prior and supplied rigid camera calibration. Different row charts use
 * piecewise linear interpolation only within their common measured interval. No
 * endpoint extrapolation, inferred cap or unseen concavity is generated.
 * Increasing uniform cubic spline spaces are tried in order until every compared
 * support meets the pixel budget or maxSpans is exhausted. Then the closest one
 * is returned with its residual as a finding. Views, rows and heights that
 * cannot be used are left out and named. A setting without a meaning is assumed
 * and named.
 */
export function fitRecoveryImageLoft(
  given: IAutoMovieRecoveryImageObservation,
  asked: IAutoMovieRecoveryImageFitPolicy,
  options: IAutoMovieRecoveryOptions = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageFit> {
  type Values = [number, number, number, number];
  const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
    "image-elliptic-loft-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  const findings: IAutoMovieRecoveryError[] = [];
  function stop(
    type: "cancelled" | "failed" | "refused",
    errors: readonly IAutoMovieRecoveryError[],
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageFit> {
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
      return stop("cancelled", [recoveryFinding(operator, "cancelled", "Cancelled before image fitting")]);

    const policy: IAutoMovieRecoveryImageFitPolicy = settleRecoverySettings(
      asked,
      "$input.policy",
      [
        "maxViews",
        "maxRows",
        "maxSpans",
        "maximumResidualPx",
        "minimumDirectionRatio",
        "minimumSplineRatio",
      ],
      findings,
    );
    const selected: IRecoveryImageViewSelection = selectRecoveryImageViews(
      given,
    );
    findings.push(...selected.findings);
    const observation: IAutoMovieRecoveryImageObservation = selected.observation;
    const prepared: ReturnType<typeof measureRecoveryImageSupports> =
      measureRecoveryImageSupports(observation, policy);
    if (!prepared.success) return stop("refused", prepared.errors);
    const { directions, supports }: IAutoMovieRecoveryImageSupportsPreparation.IResult =
      prepared.value;
    const dirCount: number = directions.length;
    const diagnostics: string[] = [
      "Lateral surface is inferred under the aligned elliptical-section prior; silhouettes do not observe hidden concavities or interior structure",
      "Only the common row-centre interval is generated; end caps and noncommon image regions remain unobserved",
      "Supplied cameras and asserted rigidity are inputs, not estimated or independently verified results",
      "Different row charts use within-domain linear support interpolation; reported residuals are conditional on segmentation and calibration",
    ];
    const unique: number[] = [];
    for (const { c } of directions) {
      const squared: number = c * c;
      if (
        unique.every((other: number): boolean => Math.abs(other - squared) > policy.minimumDirectionRatio)
      ) {
        unique.push(squared);
        if (unique.length === 3) break;
      }
    }
    if (unique.length < 3)
      diagnostics.push(
        "insufficient-directions: three separated squared-support directions are needed to test the family, so the elliptical sections are taken as given",
      );
    const radiiSolver: IAutoMovieRecoveryImageDirectionSolverCreation.IResult =
      createRecoveryImageDirectionSolver(
        directions.map(({ c, s }): [number, number] => [c * c, s * s]),
        policy.minimumDirectionRatio,
      );
    const centreSolver: IAutoMovieRecoveryImageDirectionSolverCreation.IResult =
      createRecoveryImageDirectionSolver(
        directions.map(({ c, s }): [number, number] => [c, s]),
        policy.minimumDirectionRatio,
      );
    /** Largest silhouette displacement of one section, in pixels of its view. */
    function displacement(
      row: number,
      [rx, rz, centreX, centreZ]: Values,
    ): number {
      let largest: number = 0;
      for (let view: number = 0; view < dirCount; view++) {
        const direction: (typeof directions)[number] = directions[view]!;
        const half: number = AutoMovieGeometryMath.hypot(
          direction.c * rx,
          direction.s * rz,
        );
        const midpoint: number = direction.c * centreX + direction.s * centreZ;
        const measured: (typeof supports)[number][number] = supports[view]![row]!;
        const pitch: number = observation.views[view]!.camera.pixelPitchMm;
        largest = Math.max(
          largest,
          Math.abs(midpoint - half - measured.lowerMm) / pitch,
          Math.abs(midpoint + half - measured.upperMm) / pitch,
        );
      }
      return largest;
    }
    let familyResidual: number = 0;
    const samples: IAutoMovieRecoveryImageProfileSample<Values>[] = [];
    // Row of the supports that each sample was solved from.
    const rows: number[] = [];
    const inconsistent: number[] = [];
    for (const [row, yMm] of prepared.value.stations.entries()) {
      const measured: (typeof supports)[number] = supports.map(
        (view: (typeof supports)[number]): (typeof view)[number] => view[row]!,
      );
      const [rx2, rz2]: [number, number] = radiiSolver.solve(
        measured.map(({ lowerMm, upperMm }): number => {
          const halfSpan = (upperMm - lowerMm) / 2;
          return halfSpan * halfSpan;
        }),
      );
      if (rx2 <= 0 || rz2 <= 0) {
        inconsistent.push(yMm);
        continue;
      }
      const [centreX, centreZ]: [number, number] = centreSolver.solve(
        measured.map(
          ({ lowerMm, upperMm }): number => lowerMm / 2 + upperMm / 2,
        ),
      );
      const values: Values = [Math.sqrt(rx2), Math.sqrt(rz2), centreX, centreZ];
      familyResidual = Math.max(familyResidual, displacement(row, values));
      samples.push({ yMm, values });
      rows.push(row);
    }
    if (inconsistent.length > 0)
      findings.push(recoveryAdmissionFinding(
        "$input.views",
        { heightsMm: inconsistent },
        "Widths that some ellipse has in every view.",
        `inconsistent-support: section equations do not admit positive ellipse axes at ${inconsistent.length} of ${prepared.value.stations.length} heights, which are left out`,
        "Check the azimuths and the segmentation at these heights, or fit a convex support loft.",
      ));
    if (samples.length < 2)
      return stop("refused", [recoveryAdmissionFinding(
        "$input.views",
        { heightsMm: samples.map(({ yMm }): number => yMm) },
        "At least two common heights with a section.",
        `insufficient-heights: a loft runs between two heights, and the views give ${samples.length}`,
        "Supply views that share more of the subject's height.",
      )]);
    if (familyResidual > policy.maximumResidualPx)
      findings.push(recoveryAdmissionFinding(
        "$input.policy.maximumResidualPx",
        { residualPx: familyResidual, limitPx: policy.maximumResidualPx },
        "Elliptical sections that meet every silhouette within the stated residual.",
        `unsupported-family: section support residual ${familyResidual} px exceeds ${policy.maximumResidualPx} px`,
        "Fit a convex support loft, or check the azimuths and the segmentation.",
      ));
    if (samples.length < 4)
      findings.push(recoveryAdmissionFinding(
        "$input.views",
        { heightsMm: samples.map(({ yMm }): number => yMm) },
        "At least 4 common heights.",
        `insufficient-heights: the views share ${samples.length} common heights, and one cubic span needs 4; the profile through them is a ${samples.length === 2 ? "line" : "parabola"}`,
        "Supply views that share more pixel rows.",
      ));
    const fitted: IAutoMovieRecoveryImageProfileSample<Values>[] =
      raiseRecoveryProfileSamples(samples);
    function evaluateAt(
      span: IAutoMovieEllipticLoft["spans"][number],
      y: number,
      lowerY: number,
      upperY: number,
    ): Values {
      const t: number = (y - lowerY) / (upperY - lowerY);
      const u: number = 1 - t;
      const w0: number = u * u * u;
      const w1: number = 3 * t * u * u;
      const w2: number = 3 * t * t * u;
      const w3: number = t * t * t;
      const at = (q: readonly [number, number, number, number]): number =>
        MILLIMETRES_PER_METRE * (w0 * q[0] + w1 * q[1] + w2 * q[2] + w3 * q[3]);
      return [
        at(span.radiusX),
        at(span.radiusZ),
        at(span.centreX),
        at(span.centreZ),
      ];
    }
    let best: { candidate: IAutoMovieRecoveryImageProfilesFitting.IResult; spans: number; residual: number } | null = null;
    let extent: RecoveryExtentRefusal | null = null;
    let cancelled: string | null = null;
    for (
      let spans: number = 1;
      spans <= policy.maxSpans && spans + 3 <= fitted.length;
      spans++
    ) {
      if (pollRecoveryCancellation(cancellation)) {
        cancelled = "Cancelled between profile candidates";
        break;
      }
      let candidate: IAutoMovieRecoveryImageProfilesFitting.IResult;
      try {
        candidate = fitRecoveryImageProfiles(
          fitted,
          spans,
          policy.minimumSplineRatio,
        );
      } catch (failure: unknown) {
        // More spans can follow the silhouette without crossing zero.
        if (failure instanceof RecoveryExtentRefusal) {
          extent = failure;
          continue;
        }
        // The rows no longer determine this many spans; an earlier fit stands.
        if (best !== null && readRecoverySolverRefusal(failure) !== null) break;
        throw failure;
      }
      let residual: number = 0;
      const candidateSpans: readonly IAutoMovieEllipticLoft["spans"][number][] =
        candidate.loft.spans;
      const lastSpan: number = candidateSpans.length - 1;
      let spanCursor: number = 0;
      let currentSpan: IAutoMovieEllipticLoft["spans"][number] = candidateSpans[0]!;
      let lowerY: number = currentSpan.interval.lowerY;
      let upperY: number = currentSpan.interval.upperY;
      for (const [k, { yMm }] of samples.entries()) {
        const y: number = yMm * METRES_PER_MILLIMETRE;
        if (spanCursor > 0 && y <= lowerY) {
          spanCursor = 0;
          currentSpan = candidateSpans[0]!;
          lowerY = currentSpan.interval.lowerY;
          upperY = currentSpan.interval.upperY;
        }
        while (spanCursor < lastSpan && y > upperY) {
          ++spanCursor;
          currentSpan = candidateSpans[spanCursor]!;
          lowerY = currentSpan.interval.lowerY;
          upperY = currentSpan.interval.upperY;
        }
        residual = Math.max(
          residual,
          displacement(rows[k]!, evaluateAt(currentSpan, y, lowerY, upperY)),
        );
      }
      if (best === null || residual < best.residual)
        best = { candidate, spans, residual };
      callback = true;
      options.onProgress?.("image-profile-candidate", spans, policy.maxSpans);
      callback = false;
      if (pollRecoveryCancellation(cancellation)) {
        cancelled = "Cancelled before fit transfer";
        break;
      }
      if (residual <= policy.maximumResidualPx) break;
    }
    const interruption: IAutoMovieRecoveryError[] = cancelled === null
      ? []
      : [recoveryFinding(operator, "cancelled", cancelled)];
    if (best === null) {
      if (cancelled !== null) return stop("cancelled", interruption);
      if (extent === null)
        throw new Error("fit-budget-exhausted: no profile candidate");
      return stop("refused", [recoveryAdmissionFinding(
        "$input.policy.maxSpans",
        { maxSpans: policy.maxSpans, ...extent.extent },
        "Both radii of every section are positive.",
        extent.message,
        "Allow more spans, or fit only the heights where the subject has a positive width.",
      )]);
    }
    if (best.residual > policy.maximumResidualPx && cancelled === null)
      findings.push(recoveryAdmissionFinding(
        "$input.policy.maximumResidualPx",
        { residualPx: best.residual, limitPx: policy.maximumResidualPx, spans: best.spans },
        "A profile that meets every silhouette within the stated residual.",
        `fit-budget-exhausted: the closest profile, with ${best.spans} spans, leaves a support residual of ${best.residual} px over ${policy.maximumResidualPx} px`,
        "Allow more spans or state the residual that the pictures support.",
      ));
    return completeRecovery<IAutoMovieRecoveryImageFit>(
      operator,
      "partial",
      {
        recipe: {
          family: policy.family,
          objectId: observation.objectId,
          frame: observation.frame,
          loft: best.candidate.loft,
          dimensions: { widthScale: 1, depthScale: 1, heightScale: 1 },
        },
        sources: observation.views.map(
          (
            view: IAutoMovieRecoveryImageObservation["views"][number],
          ): IAutoMovieRecoveryImageSource => ({
            id: view.id,
            sha256: view.sourceSha256,
          }),
        ),
        maximumResidualPx: best.residual,
        familyResidualPx: familyResidual,
        directionRank: {
          radii: radiiSolver.ratio,
          centres: centreSolver.ratio,
        },
        splineRankRatio: best.candidate.rankRatio,
        counts: {
          rows: samples.length,
          spans: best.spans,
          freeScalars: 4 * (best.spans + 3),
        },
        observedIntervalMm: [samples[0]!.yMm, samples[samples.length - 1]!.yMm],
        diagnostics,
      },
      diagnostics,
      [...interruption, ...findings],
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
