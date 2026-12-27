import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import type { IRecoveryCameraViewSelection } from "./IRecoveryCameraViewSelection";
import { admitRecoveryCameraScene } from "./admitRecoveryCameraScene";
import { createRecoveryCameraScene } from "./createRecoveryCameraScene";
import { observeRecoveryCameraSet } from "./observeRecoveryCameraSet";
import { relocateRecoveryCameraViews } from "./relocateRecoveryCameraViews";
import { restoreRecoveryCameraScene } from "./restoreRecoveryCameraScene";
import { selectRecoveryCameraViews } from "./selectRecoveryCameraViews";
import { settleRecoveryCameraScene } from "./settleRecoveryCameraScene";

/**
 * Estimate sparse components from two or more fixed calibrated RGB images. The
 * view pair that fixes its points best starts, unless the input names one.
 * Further images are selected by existing map support, registered
 * independently, then committed with new registered-view points and a complete
 * gauge-fixed joint fit. Failed transactions preserve the last accepted
 * component and remain in its bounded attempt/work ledger. Images that no
 * qualified observation ties to the component form further ones. A view that
 * gives no pixel chart is left out with a finding and stays in the result
 * without a pose; two usable views are enough. A setting without a meaning is
 * assumed and named.
 *
 * Completion stays partial: accepted-sparse-component does not mean all images
 * registered, metric dimensions, material truth or an editable surface. Inspect
 * null poses, coverage and stopReason. Supplied corrected pinhole K and
 * rigidity remain caller assertions. Keep borrowed RGB bytes stable until
 * return. Cancellation/progress are synchronous cooperative checkpoints; a
 * blocked event loop cannot deliver a later event-loop cancellation. Observer
 * exceptions publish no value.
 */
export function estimateRecoveryCameraScene(
  input: IAutoMovieRecoveryCameraSceneInput,
  options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress" | "extractor"> = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> {
  const operator: string = "calibrated-camera-scene-v1";
  let admitted: boolean = false,
    callback: boolean = false;
  const polling: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(polling))
      return interruptedRecovery(operator, recoveryCancellation("camera-scene-admission"));
    const selection: IRecoveryCameraViewSelection = selectRecoveryCameraViews(
      input,
    );
    const { objectId, named, order, unusable }: IRecoveryCameraViewSelection = selection;
    const findings: IAutoMovieRecoveryError[] = [...selection.findings];
    let seedViews: IAutoMovieRecoveryCameraSceneInput["seedViews"];
    if (input.seedViews !== undefined) {
      const [first, second]: readonly [number, number] = input.seedViews;
      if (first !== second && order.includes(first) && order.includes(second))
        seedViews = [order.indexOf(first), order.indexOf(second)];
      else
        findings.push(recoveryAdmissionFinding(
          "$input.seedViews", input.seedViews, "Indices of two different usable views.",
          "invalid-camera-scene: the seed names no two usable views, so the evidence chooses it",
          "Name two usable views or leave the choice to the evidence.",
        ));
    }
    const { seedViews: _named, ...given } = settleRecoveryCameraScene(
      input,
      findings,
    );
    const chosen: IAutoMovieRecoveryCameraSceneInput = {
      ...given,
      objectId,
      views: order.map((view: number) => named[view]!),
      ...(seedViews === undefined ? {} : { seedViews }),
    };
    const admission: ReturnType<typeof admitRecoveryCameraScene> = admitRecoveryCameraScene(
      chosen,
    );
    if (!admission.success)
      return interruptedRecovery(operator, {
        ...admission,
        value: null,
        errors: [...findings, ...relocateRecoveryCameraViews(admission.errors, order)],
      });
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = admission.value;
    const stable: IAutoMovieRecoveryCameraSceneInput = {
      ...chosen,
      seedPolicy: { ...chosen.seedPolicy },
      seedBudget: { ...chosen.seedBudget },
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
    const observation: ReturnType<typeof observeRecoveryCameraSet> =
      observeRecoveryCameraSet(
        stable.views,
        stable.seedPolicy,
        stable.seedBudget,
        stable.budget.maxDescriptorPairs,
        (
          phase: string,
          completed: number,
          total: number,
        ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus =>
          checkpoint(`scene-${phase}`, completed, total),
        options.extractor,
        "$input.seedBudget",
        "$input.budget.maxDescriptorPairs",
      );
    if (!observation.success)
      return interruptedRecovery(operator, {
        ...observation,
        value: null,
        errors: [...findings, ...observation.errors],
      });
    const observed: IAutoMovieRecoveryCameraSetObservation = observation.value;
    const scene: ReturnType<typeof createRecoveryCameraScene> =
      createRecoveryCameraScene(
        stable,
        observed.features,
        charts,
        observed.pairs,
        observed.descriptorComparisons,
        checkpoint,
      );
    /** Bring back the views that were left out, each at its place. */
    function restore(
      estimate: IAutoMovieRecoveryCameraSceneEstimate,
    ): IAutoMovieRecoveryCameraSceneEstimate {
      return unusable.size === 0
        ? estimate
        : restoreRecoveryCameraScene(estimate, order, selection);
    }
    if (!scene.success) {
      const stopped: typeof scene = {
        ...scene,
        value: scene.value && restore(scene.value),
        errors: [...findings, ...scene.errors],
      };
      return stopped.value?.registeredViews.length === 0 && !stopped.errors.some((
        { kind },
      ) => kind === "cancelled")
        ? { ...stopped, operator, type: "refused" }
        : interruptedRecovery(operator, stopped);
    }
    const value: IAutoMovieRecoveryCameraSceneEstimate = restore(scene.value);
    const finished: ReturnType<typeof checkpoint> = checkpoint(
      "camera-scene-ready",
      1,
      1,
    );
    return completeRecovery(
      operator,
      "partial",
      value,
      [
        `Conditional sparse component: ${value.registeredViews.length}/${value.sources.length} images; ${value.stopReason}`,
        ...value.others.map(
          (other: IAutoMovieRecoveryCameraSceneEstimate): string =>
            `Unconnected component in its own frame: ${other.registeredViews.map((view: number): string => value.sources[view]!.id).join(", ")}`,
        ),
        "Supplied intrinsics and rigidity remain assertions; physical scale, material/landmark truth, unseen geometry and an editable surface remain unobserved",
        "Global conflicts are withheld before seed geometry; failed camera/point/observation transactions preserve the last qualified checkpoint",
      ],
      [
        ...findings,
        ...(scene.warnings ?? []),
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
