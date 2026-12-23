import type {
  IAutoMovieEllipticLoft,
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
} from "@automovie/interface";

import {
  createRecoveryImageDirectionSolver,
} from "../camera-calibration/createRecoveryImageDirectionSolver";
import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import {
  prepareRecoveryImageSupports,
} from "../image-observations/prepareRecoveryImageSupports";
import { completeRecovery } from "../operation-results/completeRecovery";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { RecoveryExtentRefusal } from "../profile-fitting/RecoveryExtentRefusal";
import { fitRecoveryImageProfiles } from "../profile-fitting/fitRecoveryImageProfiles";

/**
 * Infer aligned elliptical sections from calibrated horizontal silhouette
 * supports. At each common physical Y, midpoint = cos(a) centreX + sin(a)
 * centreZ and halfWidth squared = cos(a) squared radiusX squared + sin(a)
 * squared radiusZ squared. These are support-function constraints; matching the
 * left or right contour across views as a material point would be incorrect.
 * Three distinct squared support directions permit an overdetermined family
 * check. Passed checks remain conditional on the stated ellipse prior and
 * supplied rigid camera calibration. Different row charts use piecewise linear
 * interpolation only within their common measured interval. No endpoint
 * extrapolation, inferred cap or unseen concavity is generated. Increasing
 * uniform cubic spline spaces are tried in order until every compared support
 * meets the pixel budget or maxSpans is exhausted.
 */
export function fitRecoveryImageLoft(
  observation: IAutoMovieRecoveryImageObservation,
  policy: IAutoMovieRecoveryImageFitPolicy,
  options: IAutoMovieRecoveryOptions = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageFit> {
  const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
    "image-elliptic-loft-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  let callback: boolean = false;
  try {
    if (pollRecoveryCancellation(cancellation))
      return terminateRecovery(operator, "cancelled", ["Cancelled before image fitting"]);

    if (
      !observation ||
      observation.method !== "fixed-background-channel-distance-v1" ||
      !observation.objectId.trim() ||
      !observation.frame.trim() ||
      policy.maxViews < 1 ||
      policy.maxRows < 1 ||
      policy.maxSpans < 1 ||
      policy.maximumResidualPx <= 0 ||
      policy.minimumDirectionRatio <= 0 ||
      policy.minimumDirectionRatio >= 1 ||
      policy.minimumSplineRatio <= 0 ||
      policy.minimumSplineRatio >= 1 ||
      observation.views.length < 3 ||
      observation.views.length > policy.maxViews
    )
      throw new Error(
        "invalid-image-fit: a named frame, three to maxViews observations, residual/rank thresholds and positive budgets required",
      );
    const prepared: ReturnType<typeof prepareRecoveryImageSupports> = prepareRecoveryImageSupports(
      observation,
      policy,
    );
    if (!prepared.success) return { ...prepared, operator, type: "refused" };
    const {
      lower,
      upper,
      directions,
      stations,
      supports,
    }: IAutoMovieRecoveryImageSupportsPreparation.IResult =
      prepared.value;
    const dirCount: number = directions.length;
    const unique: number[] = [];
    for (let d: number = 0; d < dirCount; ++d) {
      const c: number = directions[d]!.c;
      const squared: number = c * c;
      let duplicate: boolean = false;
      for (let u: number = 0; u < unique.length; ++u) {
        if (Math.abs(unique[u]! - squared) <= policy.minimumDirectionRatio) {
          duplicate = true;
          break;
        }
      }
      if (!duplicate) unique.push(squared);
    }
    if (unique.length < 3)
      throw new Error(
        "insufficient-directions: three separated squared-support directions are needed to test the family",
      );
    const squaredDirs: [number, number][] = new Array<[number, number]>(dirCount);
    const linearDirs: [number, number][] = new Array<[number, number]>(dirCount);
    for (let d: number = 0; d < dirCount; ++d) {
      const dir = directions[d]!;
      squaredDirs[d] = [dir.c * dir.c, dir.s * dir.s];
      linearDirs[d] = [dir.c, dir.s];
    }
    const radiiSolver: IAutoMovieRecoveryImageDirectionSolverCreation.IResult =
      createRecoveryImageDirectionSolver(squaredDirs, policy.minimumDirectionRatio);
    const centreSolver: IAutoMovieRecoveryImageDirectionSolverCreation.IResult =
      createRecoveryImageDirectionSolver(linearDirs, policy.minimumDirectionRatio);
    let familyResidual: number = 0;
    const squaredWidths: number[] = new Array<number>(dirCount);
    const midpoints: number[] = new Array<number>(dirCount);
    const stationCount: number = stations.length;
    const samples: IAutoMovieRecoveryImageProfileSample<
      [number, number, number, number]
    >[] = new Array<
      IAutoMovieRecoveryImageProfileSample<[number, number, number, number]>
    >(stationCount);
    for (let row: number = 0; row < stationCount; ++row) {
      const yMm: number = stations[row]!;
      for (let view: number = 0; view < dirCount; view++) {
        const measured: (typeof supports)[number][number] = supports[view]![row]!;
        const half: number = (measured.upperMm - measured.lowerMm) / 2;
        const midpoint: number = measured.lowerMm / 2 + measured.upperMm / 2;
        squaredWidths[view] = half * half;
        midpoints[view] = midpoint;
      }
      const [rx2, rz2]: [number, number] = radiiSolver.solve(squaredWidths);
      const [centreX, centreZ]: [number, number] =
        centreSolver.solve(midpoints);
      if (rx2 <= 0 || rz2 <= 0)
        throw new Error(
          "inconsistent-support: section equations do not admit positive ellipse axes",
        );
      const rx: number = Math.sqrt(rx2);
      const rz: number = Math.sqrt(rz2);
      const values: [number, number, number, number] = [rx, rz, centreX, centreZ];
      for (let view: number = 0; view < dirCount; view++) {
        const direction: (typeof directions)[number] = directions[view]!;
        const half: number = Math.hypot(direction.c * rx, direction.s * rz);
        const midpoint: number = direction.c * centreX + direction.s * centreZ;
        const measured = supports[view]![row]!;
        const pitch: number = observation.views[view]!.camera.pixelPitchMm;
        const rLo: number = Math.abs(midpoint - half - measured.lowerMm) / pitch;
        const rHi: number = Math.abs(midpoint + half - measured.upperMm) / pitch;
        if (rLo > familyResidual) familyResidual = rLo;
        if (rHi > familyResidual) familyResidual = rHi;
      }
      if (familyResidual > policy.maximumResidualPx)
        throw new Error(
          `unsupported-family: section support residual at least ${familyResidual} px exceeds ${policy.maximumResidualPx} px`,
        );
      samples[row] = { yMm, values };
    }
    const fittedOut: [number, number, number, number] = [0, 0, 0, 0];
    function evaluateInto(loft: IAutoMovieEllipticLoft, yMm: number): void {
      const y: number = yMm * 0.001;
      const loftSpans = loft.spans;
      let span: IAutoMovieEllipticLoft["spans"][number] =
        loftSpans[loftSpans.length - 1]!;
      for (let i: number = 0; i < loftSpans.length; ++i) {
        const cand = loftSpans[i]!;
        if (y <= cand.interval.upperY) {
          span = cand;
          break;
        }
      }
      const t: number =
        (y - span.interval.lowerY) /
        (span.interval.upperY - span.interval.lowerY);
      const u: number = 1 - t;
      const w0: number = u * u * u;
      const w1: number = 3 * t * u * u;
      const w2: number = 3 * t * t * u;
      const w3: number = t * t * t;
      const rx = span.radiusX;
      const rz = span.radiusZ;
      const cx = span.centreX;
      const cz = span.centreZ;
      fittedOut[0] =
        1000 * (w0 * rx[0] + w1 * rx[1] + w2 * rx[2] + w3 * rx[3]);
      fittedOut[1] =
        1000 * (w0 * rz[0] + w1 * rz[1] + w2 * rz[2] + w3 * rz[3]);
      fittedOut[2] =
        1000 * (w0 * cx[0] + w1 * cx[1] + w2 * cx[2] + w3 * cx[3]);
      fittedOut[3] =
        1000 * (w0 * cz[0] + w1 * cz[1] + w2 * cz[2] + w3 * cz[3]);
    }
    let last: string = `the views share ${samples.length} common heights, and one cubic span needs 4`;
    let extent: RecoveryExtentRefusal | null = null;
    for (
      let spans: number = 1;
      spans <= policy.maxSpans && spans + 3 <= samples.length;
      spans++
    ) {
      if (pollRecoveryCancellation(cancellation))
        return terminateRecovery(
          operator,
          "cancelled",
          ["Cancelled between profile candidates"],
        );
      let candidate: IAutoMovieRecoveryImageProfilesFitting.IResult;
      try {
        candidate = fitRecoveryImageProfiles(
          samples,
          spans,
          policy.minimumSplineRatio,
        );
      } catch (failure: unknown) {
        // More spans can follow the silhouette without crossing zero.
        if (!(failure instanceof RecoveryExtentRefusal)) throw failure;
        extent = failure;
        continue;
      }
      extent = null;
      let residual: number = 0;
      for (let row: number = 0; row < stationCount; row++) {
        evaluateInto(candidate.loft, stations[row]!);
        const f0: number = fittedOut[0];
        const f1: number = fittedOut[1];
        const f2: number = fittedOut[2];
        const f3: number = fittedOut[3];
        for (let view: number = 0; view < dirCount; view++) {
          const direction: (typeof directions)[number] = directions[view]!;
          const half: number = Math.hypot(direction.c * f0, direction.s * f1);
          const midpoint: number = direction.c * f2 + direction.s * f3;
          const measured = supports[view]![row]!;
          const pitch: number = observation.views[view]!.camera.pixelPitchMm;
          const rLo: number =
            Math.abs(midpoint - half - measured.lowerMm) / pitch;
          const rHi: number =
            Math.abs(midpoint + half - measured.upperMm) / pitch;
          if (rLo > residual) residual = rLo;
          if (rHi > residual) residual = rHi;
        }
      }
      callback = true;
      options.onProgress?.("image-profile-candidate", spans, policy.maxSpans);
      callback = false;
      const cancelled: boolean = pollRecoveryCancellation(cancellation);
      if (residual > policy.maximumResidualPx) {
        if (cancelled)
          return terminateRecovery(operator, "cancelled", ["Cancelled before fit transfer"]);
        last = `support residual ${residual} px`;
        continue;
      }
      const diagnostics: string[] = [
        "Lateral surface is inferred under the aligned elliptical-section prior; silhouettes do not observe hidden concavities or interior structure",
        "Only the common row-centre interval is generated; end caps and noncommon image regions remain unobserved",
        "Supplied cameras and asserted rigidity are inputs, not estimated or independently verified results",
        "Different row charts use within-domain linear support interpolation; reported residuals are conditional on segmentation and calibration",
      ];
      return completeRecovery<IAutoMovieRecoveryImageFit>(
        operator,
        "partial",
        {
          recipe: {
            family: policy.family,
            objectId: observation.objectId,
            frame: observation.frame,
            loft: candidate.loft,
            dimensions: { widthScale: 1, depthScale: 1, heightScale: 1 },
            coverage: {
              lateralSurface: "inferred-under-aligned-ellipse-prior",
              endCaps: "unobserved",
              interior: "unobserved",
              cameras: "supplied",
            },
          },
          cohort: observation.cohort,
          sources: observation.views.map(
            (
              view: IAutoMovieRecoveryImageObservation["views"][number],
            ): IAutoMovieRecoveryImageSource => ({
              id: view.id,
              sha256: view.sourceSha256,
            }),
          ),
          maximumResidualPx: residual,
          familyResidualPx: familyResidual,
          directionRank: {
            radii: radiiSolver.ratio,
            centres: centreSolver.ratio,
          },
          splineRankRatio: candidate.rankRatio,
          counts: {
            rows: stations.length,
            spans,
            freeScalars: 4 * (spans + 3),
          },
          observedIntervalMm: [lower, upper],
          diagnostics,
        },
        diagnostics,
        cancelled ? [recoveryFinding(operator, "cancelled", "Cancelled before fit transfer")] : [],
      );
    }
    if (extent !== null)
      return {
        ...refuseRecoveryAdmission(
          "$input.policy.maxSpans",
          { maxSpans: policy.maxSpans, ...extent.extent },
          "Both radii of every section are positive.",
          extent.message,
          "Allow more spans, or fit only the heights where the subject has a positive width.",
        ),
        operator,
        type: "refused",
      };
    throw new Error(
      `fit-budget-exhausted: ${last}; no candidate met every support constraint`,
    );
  } catch (failure: unknown) {
    return terminateRecovery(
      operator,
      cancellation.requested
        ? "cancelled"
        : cancellation.callback || callback
          ? "failed"
          : "refused",
      [failure instanceof Error ? failure.message : String(failure)],
    );
  }
}
