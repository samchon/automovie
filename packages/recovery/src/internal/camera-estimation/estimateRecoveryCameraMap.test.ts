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

  test("refuses too few views and insufficient pixel budgets before any observation", (): void => {
    const malformed: [label: string, mutate: (value: IAutoMovieRecoveryCameraMapInput) => void][] = [
      ["one view", (value) => (value.views = value.views.slice(0, 1))],
      ["over aggregate pixels", (value) => (value.budget.maxPixels = 2)],
      ["over seed pixels", (value) => (value.seedBudget.maxPixels = 1)],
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

  test("names every replaced input and preserves the three view slots", (): void => {
    const variants: [string, (value: IAutoMovieRecoveryCameraMapInput) => void][] = [
      ["$input.objectId", (value) => (value.objectId = " ")],
      ["$input.seedViews", (value) => (value.seedViews = [1, 1])],
      ["$input.seedViews", (value) => (value.seedViews = [0, 3])],
      ["$input.views[2].id", (value) => (value.views[2]!.id = value.views[1]!.id)],
      ["$input.views[2].pixelProvenance", (value) => (value.views[2]!.pixelProvenance = "")],
      ["$input.views[2].rgb8", (value) => (value.views[2]!.width = 0.5)],
      ["$input.views[2].rgb8", (value) => (value.views[2]!.rgb8 = new Uint8Array(2))],
      ["$input.views[2].camera.focalPx", (value) => (value.views[2]!.camera.focalPx[1] = 0)],
      ["$input.views[2].camera.uncertaintyPx", (value) => (value.views[2]!.camera.uncertaintyPx = -1)],
      ["$input.budget.maxRefinementIterations", (value) => (value.budget.maxRefinementIterations = 0)],
      ["$input.budget.minimumResectionTrials", (value) => (value.budget.minimumResectionTrials = value.budget.maxResectionTrials + 1)],
      ["$input.seedBudget.minimumRansacTrials", (value) => (value.seedBudget.minimumRansacTrials = value.seedBudget.maxRansacTrials + 1)],
      ["$input.policy.minimumResectionInlierFraction", (value) => (value.policy.minimumResectionInlierFraction = 0)],
      ["$input.policy.minimumResectionInliers", (value) => (value.policy.minimumResectionInliers = 3)],
      ["$input.policy.minimumPointParallaxRadians", (value) => (value.policy.minimumPointParallaxRadians = Math.PI / 2)],
      ["$input.policy.samplingConfidence", (value) => (value.policy.samplingConfidence = 1)],
      ["$input.policy.samplingSeed", (value) => (value.policy.samplingSeed = -1)],
      ["$input.seedPolicy.samplingSeed", (value) => (value.seedPolicy.samplingSeed = 2 ** 32)],
      ["$input.policy.minimumDesignSingularRatio", (value) => (value.policy.minimumDesignSingularRatio = 1)],
      ["$input.policy.maximumDltNullRatio", (value) => (value.policy.maximumDltNullRatio = -1)],
      ["$input.seedPolicy.descriptorDistanceRatio", (value) => (value.seedPolicy.descriptorDistanceRatio = 1)],
    ];
    for (const [path, mutate] of variants) {
      const input: IAutoMovieRecoveryCameraMapInput = createInput();
      mutate(input);
      const phases: string[] = [];
      const outcome = estimateRecoveryCameraMap(input, {
        onProgress: (phase: string): void => {
          phases.push(phase);
        },
      });
      assert.ok(!outcome.success && outcome.type === "partial" && outcome.value !== null, path);
      assert.deepEqual(outcome.errors.map((error) => [error.kind, error.path]), [["admission", path]]);
      assert.equal(phases.at(-1), "camera-scene-ready");
      assert.equal(outcome.value.stopReason, "seed-refused");
      assert.deepEqual(outcome.value.poses, [null, null, null]);
      assert.deepEqual(outcome.value.unregisteredViews, [0, 1, 2]);
    }
  });

  test("a feature limit above the candidate limit leaves the observations unchanged", (): void => {
    const input: IAutoMovieRecoveryCameraMapInput = createInput();
    const before: IAutoMovieRecoveryCameraSceneEstimate = value(estimateRecoveryCameraMap(input));
    input.seedBudget.maxFeatures = input.seedBudget.maxCandidates + 1;
    const after: IAutoMovieRecoveryCameraSceneEstimate = value(estimateRecoveryCameraMap(input));
    assert.deepEqual(after.featureCounts, before.featureCounts);
    assert.deepEqual(after.registration, before.registration);
    assert.equal(after.stopReason, before.stopReason);
  });
});
