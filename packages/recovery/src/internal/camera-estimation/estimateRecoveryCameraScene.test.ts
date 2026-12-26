import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { recoveryReasons } from "../test/recoveryReasons";
import { createRecoverySceneInput } from "../test/recovery/createRecoverySceneInput";
import { estimateRecoveryCameraScene } from "./estimateRecoveryCameraScene";

describe("estimateRecoveryCameraScene", (): void => {
  // One-pixel uniform images yield no features, so extraction completes
  // without qualifying any camera.
  function createInput(): IAutoMovieRecoveryCameraSceneInput {
    return createRecoverySceneInput(1, 1);
  }
  function value(result: IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate>): IAutoMovieRecoveryCameraSceneEstimate {
    if (!result.success || result.type !== "partial" || result.value === null)
      throw new Error(`completed partial value required: ${recoveryReasons(result).join()}`);
    return result.value;
  }

  test("retains the ready sparse scene and its coverage limits on cancellation", (): void => {
    const completed: ReturnType<typeof estimateRecoveryCameraScene> = estimateRecoveryCameraScene(createInput());
    assert.ok(completed.success);
    const controller: AbortController = new AbortController();
    const result: ReturnType<typeof estimateRecoveryCameraScene> = estimateRecoveryCameraScene(createInput(), {
      cancelled: (): boolean => controller.signal.aborted,
      onProgress: (phase: string): void => {
        if (phase === "camera-scene-ready") controller.abort();
      },
    });
    assert.ok(!result.success && result.type === "cancelled");
    assert.equal(result.errors[0]?.path, "camera-scene-ready");
    assert.deepEqual(result.value, completed.value);
    assert.deepEqual(result.warnings, completed.warnings);
  });

  test("completes empty extraction without claiming scene qualification", (): void => {
    const input: IAutoMovieRecoveryCameraSceneInput = createInput();
    const estimate: IAutoMovieRecoveryCameraSceneEstimate = value(
      estimateRecoveryCameraScene(input, {
        onProgress: (): void => {
          input.objectId = "mutated";
          input.policy.maximumReprojectionErrorPx = 99;
          input.views[4].camera.focalPx[0] = 1;
        },
      }),
    );
    assert.deepEqual(
      [
        estimate.status,
        estimate.sources.length,
        estimate.poses,
        estimate.registration.map((row) => row.status),
        estimate.featureCounts,
        estimate.work.jointFits,
        estimate.refusedSeedJoint,
      ],
      ["refused", 5, [null, null, null, null, null], new Array<string>(5).fill("not-attempted"), [0, 0, 0, 0, 0], 0, undefined],
    );
    assert.deepEqual(
      [estimate.objectId, estimate.policy.maximumReprojectionErrorPx, estimate.sources[4].camera.focalPx[0]],
      ["analytic-visibility-chain", 2, 820],
      "progress callbacks cannot rewrite the admitted copy",
    );
  });

  test("publishes no value after cancellation or an observer failure", (): void => {
    const before: AbortController = new AbortController();
    before.abort();
    const during: AbortController = new AbortController();
    const outcomes: IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate>[] = [
      estimateRecoveryCameraScene(createInput(), { cancelled: (): boolean => before.signal.aborted }),
      estimateRecoveryCameraScene(createInput(), { cancelled: (): boolean => during.signal.aborted, onProgress: (): void => during.abort() }),
      estimateRecoveryCameraScene(createInput(), {
        onProgress: (): void => {
          // A geometry-like message must not be swallowed as a candidate refusal.
          throw new Error("camera-map: observer is not a numerical candidate refusal");
        },
      }),
    ];
    assert.deepEqual(
      outcomes.map((outcome) => [outcome.success, outcome.type, outcome.value]),
      [
        [false, "cancelled", null],
        [false, "cancelled", null],
        [false, "failed", null],
      ],
    );
  });

  test("refuses malformed input before any scene observation", (): void => {
    const malformed: [label: string, mutate: (value: IAutoMovieRecoveryCameraSceneInput) => void][] = [
      ["one view", (value) => (value.views = value.views.slice(0, 1))],
      ["extra view beyond cap", (value) => (value.budget.maxViews = 4)],
      ["aggregate pixel exhaustion", (value) => (value.budget.maxPixels = 4)],
      ["seed pixel exhaustion", (value) => (value.seedBudget.maxPixels = 1)],
      ["one usable view", (value) => value.views.slice(1).forEach((view) => (view.rgb8 = new Uint8Array(2)))],
    ];
    for (const [label, mutate] of malformed) {
      const input: IAutoMovieRecoveryCameraSceneInput = createInput();
      mutate(input);
      let observed: boolean = false;
      const outcome: IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> = estimateRecoveryCameraScene(input, {
        onProgress: (): void => {
          observed = true;
        },
      });
      assert.deepEqual([outcome.success, outcome.type, outcome.value, observed], [false, "refused", null, false], label);
      assert.ok(!outcome.success, label);
      assert.equal(outcome.errors[0]!.kind, "admission", label);
    }
  });

  test("reports each assumed limit or policy alongside the unregistered views", (): void => {
    const variants: [string, (value: IAutoMovieRecoveryCameraSceneInput) => void][] = [
      ["$input.budget.maxViews", (value) => (value.budget.maxViews = 0)],
      ["$input.budget.maxSeedPairs", (value) => (value.budget.maxSeedPairs = 0)],
      ["$input.policy.maximumDltNullRatio", (value) => (value.policy.maximumDltNullRatio = 1)],
    ];
    for (const [path, mutate] of variants) {
      const input: IAutoMovieRecoveryCameraSceneInput = createInput();
      mutate(input);
      const phases: string[] = [];
      const outcome = estimateRecoveryCameraScene(input, {
        onProgress: (phase: string): void => {
          phases.push(phase);
        },
      });
      assert.ok(!outcome.success && outcome.type === "partial" && outcome.value !== null, path);
      assert.deepEqual(outcome.errors.map((error) => [error.kind, error.path]), [["admission", path]]);
      assert.equal(phases.at(-1), "camera-scene-ready");
      assert.equal(outcome.value.stopReason, "seed-refused");
      assert.deepEqual(outcome.value.unregisteredViews, [0, 1, 2, 3, 4]);
    }
  });

  test("estimates from the usable views and returns the others at their places", (): void => {
    const input: IAutoMovieRecoveryCameraSceneInput = createInput();
    input.views[3]!.rgb8 = new Uint8Array(2);
    input.views[4]!.id = input.views[1]!.id;
    input.seedViews = [1, 3];
    const outcome: IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> = estimateRecoveryCameraScene(input);
    assert.ok(!outcome.success && outcome.type === "partial" && outcome.value !== null);
    assert.deepEqual(
      outcome.errors.map(({ path }) => path),
      ["$input.views[3].rgb8", "$input.views[4].id", "$input.seedViews"],
    );
    const estimate: IAutoMovieRecoveryCameraSceneEstimate = outcome.value;
    assert.deepEqual(
      estimate.sources.map(({ id }) => id),
      ["scene-view-0", "scene-view-1", "scene-view-2", "scene-view-3", "view-4"],
    );
    assert.deepEqual(
      [estimate.poses, estimate.featureCounts, estimate.unregisteredViews],
      [[null, null, null, null, null], [0, 0, 0, 0, 0], [0, 1, 2, 3, 4]],
    );
    assert.deepEqual(estimate.registration[3], {
      viewIndex: 3,
      status: "not-attempted",
      candidates: 0,
      lastAttempt: null,
      reasons: [outcome.errors[0]!.reason],
    });
  });

  test("keeps a seed refusal for three images under the smallest positive scene limits", (): void => {
    const input: IAutoMovieRecoveryCameraSceneInput = createInput();
    input.views = input.views.slice(0, 3);
    Object.assign(input.budget, {
      maxViews: 3,
      maxPixels: 3,
      maxDescriptorPairs: 1,
      maxTracks: 1,
      maxObservations: 1,
      maxResectionTrials: 1,
      minimumResectionTrials: 1,
      maxLocalRefinements: 1,
      maxRefinementIterations: 1,
      maxSingularSweeps: 1,
    });
    input.seedBudget.maxPixels = 2;
    const estimate: IAutoMovieRecoveryCameraSceneEstimate = value(estimateRecoveryCameraScene(input));
    assert.deepEqual(
      [
        estimate.stopReason,
        estimate.poses.length,
        estimate.sources.map((source) => source.id),
        estimate.registration.length,
        estimate.unregisteredViews,
        estimate.work.cameraAttempts,
      ],
      ["seed-refused", 3, input.views.map((view) => view.id), 3, [0, 1, 2], 0],
    );
  });
});
