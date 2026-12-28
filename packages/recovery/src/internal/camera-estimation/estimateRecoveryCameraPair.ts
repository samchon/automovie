import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraPairAdmission,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "../contracts";

import { matchRecoveryImageFeatures } from "../camera-tracks/matchRecoveryImageFeatures";
import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { RECOVERY_SCALE_SPACE_EXTRACTOR } from "../image-descriptors/RECOVERY_SCALE_SPACE_EXTRACTOR";
import { observeRecoveryImageFeatures } from "../image-descriptors/observeRecoveryImageFeatures";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import type { IRecoveryCameraViewSelection } from "./IRecoveryCameraViewSelection";
import { admitRecoveryCameraPair } from "./admitRecoveryCameraPair";
import { createRecoveryCameraEstimate } from "./createRecoveryCameraEstimate";
import { relocateRecoveryCameraViews } from "./relocateRecoveryCameraViews";
import { selectRecoveryCameraViews } from "./selectRecoveryCameraViews";
import { settleRecoveryCameraSeedControls } from "./settleRecoveryCameraSeedControls";

/**
 * Observe automatic image correspondences and estimate a calibrated relative
 * pose. Two unchanged RGB charts, corrected supplied intrinsics and a static
 * scene are caller premises. Integer coordinates denote pixel centres.
 * Scale-invariant features, their matching and calibrated consensus require no
 * manual point, mask, trained model or reference geometry; `extractor` puts
 * another way to observe features in their place.
 * Appearance repetition, occlusion and large viewpoint changes may leave no
 * observable camera and must be refused. The first two views with a pixel chart
 * are compared; every other view is named by a finding, and so is a setting
 * without a meaning, which is assumed.
 *
 * A completed operation is partial: the artifact may accept a conditional
 * relative pose or record every camera refusal, and neither outcome recovers a
 * surface or physical scale. A cancellation preserves any usable observations.
 * Cancellation is cooperative at progress checkpoints; a blocked
 * synchronous event loop cannot receive a later event-loop cancellation. Caller
 * callbacks may request cancellation but cannot change the admitted policy or
 * provenance.
 */
export function estimateRecoveryCameraPair(
  input: IAutoMovieRecoveryCameraPairInput,
  options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress" | "extractor"> = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraPairEstimate> {
  const operator: string = "calibrated-image-pair-v1";
  let admitted: boolean = false,
    callback: boolean = false;
  const polling: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(polling))
      return interruptedRecovery(operator, recoveryCancellation("camera-observation"));
    const { objectId, named, order, findings: selected }: IRecoveryCameraViewSelection =
      selectRecoveryCameraViews(input);
    const findings: IAutoMovieRecoveryError[] = [...selected];
    if (order.length > 2)
      findings.push(recoveryAdmissionFinding(
        "$input.views", input.views.length, "Exactly two views.",
        "invalid-camera-input: a pair has two views, so only the first two usable ones are compared",
        "Supply the two views to compare, or estimate a scene from all of them.",
      ));
    const pair: number[] = order.slice(0, 2);
    /** Tell what was wrong with the views together with what stopped the work. */
    function stop(
      failure: IAutoMovieResult.IFailure<IAutoMovieRecoveryCameraPairEstimate | null, IAutoMovieRecoveryError>,
    ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraPairEstimate> {
      return interruptedRecovery<IAutoMovieRecoveryCameraPairEstimate>(
        operator,
        { ...failure, errors: [...findings, ...failure.errors] },
      );
    }
    const chosen: IAutoMovieRecoveryCameraPairInput = {
      ...input,
      objectId,
      views: pair.map((view: number) => named[view]!),
      ...settleRecoveryCameraSeedControls(input.policy, input.budget, findings),
    };
    const admission: ReturnType<typeof admitRecoveryCameraPair> = admitRecoveryCameraPair(
      chosen,
    );
    if (!admission.success)
      return stop({ ...admission, value: null, errors: relocateRecoveryCameraViews(admission.errors, pair) });
    const prepared: IAutoMovieRecoveryCameraPairAdmission.IResult = admission.value;
    const stable: IAutoMovieRecoveryCameraPairInput = {
      ...chosen,
      policy: { ...chosen.policy },
      budget: { ...chosen.budget },
      views: chosen.views.map(
        (view: (typeof chosen.views)[number]): typeof view => ({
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
    function checkpoint(
      phase: string,
      completed: number,
      total: number,
    ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus {
      if (pollRecoveryCancellation(polling)) return recoveryCancellation(phase);
      callback = true;
      options.onProgress?.(phase, completed, total);
      callback = false;
      return pollRecoveryCancellation(polling)
        ? recoveryCancellation(phase)
        : undefined;
    }
    const features: IAutoMovieRecoveryImageFeaturesExtraction.IResult[] = [];
    const start: ReturnType<typeof checkpoint> = checkpoint(
      "image-features",
      0,
      2,
    );
    if (start?.success === false) return stop(start);
    for (const view of stable.views) {
      const extracted: ReturnType<typeof observeRecoveryImageFeatures> =
        observeRecoveryImageFeatures(
          view,
          stable.policy,
          stable.budget,
          options.extractor ?? RECOVERY_SCALE_SPACE_EXTRACTOR,
        );
      if (!extracted.success) return stop(extracted);
      features.push(extracted.value);
      const polled: ReturnType<typeof checkpoint> = checkpoint(
        "image-features",
        features.length,
        2,
      );
      if (polled?.success === false) return stop(polled);
    }
    const matching: ReturnType<typeof checkpoint> = checkpoint(
      "descriptor-matching",
      0,
      1,
    );
    if (matching?.success === false) return stop(matching);
    const matches: ReturnType<typeof matchRecoveryImageFeatures> =
      matchRecoveryImageFeatures(
        features[0]!,
        features[1]!,
        stable.policy.descriptorDistanceRatio,
        stable.budget.maxDescriptorPairs,
        "$input.budget.maxDescriptorPairs",
      );
    if (!matches.success) return stop(matches);
    const matched: ReturnType<typeof checkpoint> = checkpoint(
      "descriptor-matching",
      1,
      1,
    );
    const estimated: ReturnType<typeof createRecoveryCameraEstimate> =
      createRecoveryCameraEstimate(
        stable,
        features,
        matches.value,
        prepared.charts,
        checkpoint,
        matched,
      );
    if (!estimated.success) return stop(estimated);
    const value: IAutoMovieRecoveryCameraPairEstimate = estimated.value;
    const finished: ReturnType<typeof checkpoint> = checkpoint(
      "observations-ready",
      1,
      1,
    );
    return completeRecovery(
      operator,
      "partial",
      value,
      [
        value.success
          ? "Conditional calibrated relative pose accepted"
          : `Camera refused: ${value.refusalReasons.join(", ")}`,
        "Supplied intrinsics and scene rigidity are assertions; metric scale, unseen geometry and a recovered surface remain unobserved",
        "Deterministic sampling targets and local fit residuals do not establish physical correspondence truth or estimated covariance",
      ],
      [
        ...findings,
        ...(estimated.warnings ?? []),
        ...(finished?.success === false ? finished.errors : []),
      ],
    );
  } catch (error: unknown) {
    return terminateRecovery(
      operator,
      admitted || callback || polling.callback ? "failed" : "refused",
      [error instanceof Error ? error.message : String(error)],
    );
  }
}
