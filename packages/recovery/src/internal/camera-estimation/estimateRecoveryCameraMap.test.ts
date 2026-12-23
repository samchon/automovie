import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { recoveryReasons } from "../test/recoveryReasons";
import { estimateRecoveryCameraMap } from "./estimateRecoveryCameraMap";

describe("estimateRecoveryCameraMap", (): void => {
  // One-pixel uniform images yield no features, so the run completes with a
  // measured refusal of the best pair.
  function createInput(): IAutoMovieRecoveryCameraMapInput {
    return createRecoveryMapInput(1, 1);
  }
  function value(result: IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate>): IAutoMovieRecoveryCameraSceneEstimate {
    if (!result.success || result.type !== "partial" || result.value === null)
      throw new Error(`completed partial value required: ${recoveryReasons(result).join()}`);
    return result.value;
  }

  test("completes any number of views from two under the limits of the stages alone", (): void => {
    for (const count of [2, 3]) {
      const input: IAutoMovieRecoveryCameraMapInput = createInput();
      input.views = input.views.slice(0, count);
      const estimate: IAutoMovieRecoveryCameraSceneEstimate = value(estimateRecoveryCameraMap(input));
      assert.deepEqual(
        [estimate.status, estimate.stopReason, estimate.sources.length, estimate.featureCounts],
        ["refused", "seed-refused", count, new Array<number>(count).fill(0)],
      );
    }
  });

  test("refuses malformed input before any observation", (): void => {
    const malformed: [label: string, mutate: (value: IAutoMovieRecoveryCameraMapInput) => void][] = [
      ["blank scene identity", (value) => (value.objectId = " ")],
      ["one view", (value) => (value.views = value.views.slice(0, 1))],
      ["a seed of one view", (value) => (value.seedViews = [1, 1])],
      ["a seed beyond the views", (value) => (value.seedViews = [0, 3])],
      ["duplicate view identity", (value) => (value.views[2]!.id = value.views[1]!.id)],
      ["empty provenance", (value) => (value.views[2]!.pixelProvenance = "")],
      ["sub-pixel width", (value) => (value.views[2]!.width = 0.5)],
      ["truncated RGB", (value) => (value.views[2]!.rgb8 = new Uint8Array(2))],
      ["invalid focal length", (value) => (value.views[2]!.camera.focalPx[1] = 0)],
      ["negative uncertainty", (value) => (value.views[2]!.camera.uncertaintyPx = -1)],
      ["over aggregate pixels", (value) => (value.budget.maxPixels = 2)],
      ["over seed pixels", (value) => (value.seedBudget.maxPixels = 1)],
      ["zero work", (value) => (value.budget.maxRefinementIterations = 0)],
      ["reversed map trial limits", (value) => (value.budget.minimumResectionTrials = value.budget.maxResectionTrials + 1)],
      ["reversed seed trial limits", (value) => (value.seedBudget.minimumRansacTrials = value.seedBudget.maxRansacTrials + 1)],
      ["more retained features than candidates", (value) => (value.seedBudget.maxFeatures = value.seedBudget.maxCandidates + 1)],
      ["zero inlier fraction", (value) => (value.policy.minimumResectionInlierFraction = 0)],
      ["low inlier count", (value) => (value.policy.minimumResectionInliers = 3)],
      ["right-angle parallax minimum", (value) => (value.policy.minimumPointParallaxRadians = Math.PI / 2)],
      ["unit stopping confidence", (value) => (value.policy.samplingConfidence = 1)],
      ["negative seed", (value) => (value.policy.samplingSeed = -1)],
      ["seed above 32 bits", (value) => (value.seedPolicy.samplingSeed = 2 ** 32)],
      ["closed rank endpoint", (value) => (value.policy.minimumDesignSingularRatio = 1)],
      ["negative DLT ratio", (value) => (value.policy.maximumDltNullRatio = -1)],
      ["invalid seed descriptor ratio", (value) => (value.seedPolicy.descriptorDistanceRatio = 1)],
    ];
    for (const [label, mutate] of malformed) {
      const input: IAutoMovieRecoveryCameraMapInput = createInput();
      mutate(input);
      let called: boolean = false;
      const refused: IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> = estimateRecoveryCameraMap(input, {
        onProgress: (): void => {
          called = true;
        },
      });
      assert.deepEqual([refused.success, refused.type, refused.value, called], [false, "refused", null, false], label);
      assert.ok(!refused.success, label);
      assert.equal(refused.errors[0]!.kind, "admission", label);
    }
  });
});
