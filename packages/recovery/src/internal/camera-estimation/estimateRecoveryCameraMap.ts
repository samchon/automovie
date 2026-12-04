import type {
  AutoMovieRecoveryOperator,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapEstimate,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import type { IRecoveryCancellation } from "../IRecoveryCancellation";
import { pollRecoveryCancellation } from "../pollRecoveryCancellation";
import { AutoMovieRecoveryCameraMap } from "../../observation/AutoMovieRecoveryCameraMap";
import { AutoMovieRecoveryObservation } from "../../observation/AutoMovieRecoveryObservation";

/*
 * Observe three fixed calibrated RGB images and register a sparse camera triad.
 * The first two are the explicit seed; the third is resected against their
 * independently triangulated points before joint reprojection refinement.
 * Corrected supplied intrinsics and a rigid scene remain caller assertions.
 *
 * Completion is partial: inspect the value's accepted-sparse-map, seed-only or
 * refused state. Sparse points are fitting evidence, not an editable recovered
 * surface, physical scale, covariance or proof of material correspondence.
 * Cancellation is synchronous and cooperative between bounded observation,
 * matching, proposal and complete local-fit phases. A blocked event loop cannot
 * deliver a later event-loop cancellation. Keep borrowed RGB bytes stable until
 * return.
 */
export function estimateRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
  options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress"> = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraMapEstimate> {
  const operator: AutoMovieRecoveryOperator = "calibrated-three-camera-map-v1";
  const cancellation: Error = new Error(
    "Camera map cancelled at a cooperative checkpoint",
  );
  let admitted: boolean = false,
    callback: boolean = false;
  const polling: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(polling)) throw cancellation;
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] =
      AutoMovieRecoveryCameraMap.admitCameraMap(input);
    const stable: IAutoMovieRecoveryCameraMapInput = {
      ...input,
      seedPolicy: { ...input.seedPolicy },
      seedBudget: { ...input.seedBudget },
      policy: { ...input.policy },
      budget: { ...input.budget },
      views: input.views.map(
        (view: (typeof input.views)[number]): typeof view => ({
          ...view,
          camera: {
            ...view.camera,
            focalPx: [...view.camera.focalPx],
            principalPointPx: [...view.camera.principalPointPx],
          },
        }),
      ),
    };
    admitted = true;
    function checkpoint(phase: string, completed: number, total: number): void {
      if (pollRecoveryCancellation(polling)) throw cancellation;
      callback = true;
      options.onProgress?.(phase, completed, total);
      callback = false;
      if (pollRecoveryCancellation(polling)) throw cancellation;
    }
    const observed: IAutoMovieRecoveryCameraSetObservation =
      AutoMovieRecoveryObservation.observeCameraSet(
        stable.views,
        stable.seedPolicy,
        stable.seedBudget,
        stable.budget.maxDescriptorPairs,
        (phase: string, completed: number, total: number): void =>
          checkpoint(`map-${phase}`, completed, total),
      );
    const value: IAutoMovieRecoveryCameraMapEstimate = AutoMovieRecoveryCameraMap.createCameraMap(
      stable,
      observed.features,
      charts,
      observed.pairs,
      observed.descriptorComparisons,
      checkpoint,
    );
    checkpoint("camera-map-ready", 1, 1);
    return {
      operator,
      success: true,
      type: "partial",
      value,
      diagnostics: [
        value.status === "accepted-sparse-map"
          ? "Conditional three-camera sparse map accepted"
          : `Map incomplete: ${value.refusalReasons.join(", ")}`,
        "Supplied intrinsics and rigidity remain assertions; metric scale, covariance, material correspondence truth, unseen geometry and an editable surface remain unobserved",
        "Only seed-supported tracks are triangulated in this version; conflicting and unsupported tracks remain explicit",
      ],
    };
  } catch (error: unknown) {
    if (error === cancellation && !callback && !polling.callback)
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: [cancellation.message],
      };
    return {
      operator,
      success: false,
      type: admitted || callback || polling.callback ? "failed" : "refused",
      diagnostics: [error instanceof Error ? error.message : String(error)],
    };
  }
}
