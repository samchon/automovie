import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraSceneBudget, IAutoMovieRecoverySceneWork } from "@automovie/interface";

import { createRecoverySceneInput } from "../test/recovery/createRecoverySceneInput";
import { checkRecoverySceneBudget } from "./checkRecoverySceneBudget";

describe("checkRecoverySceneBudget", (): void => {
  const budget: IAutoMovieRecoveryCameraSceneBudget = createRecoverySceneInput(1, 1).budget;
  const work: IAutoMovieRecoverySceneWork = {
    cameraAttempts: 3, resectionTrials: 40, triangulations: 50, triangulationRefusals: 9, jointFits: 6, jointIterations: 70,
  };
  const limits = [
    ["cameraAttempts", "maxCameraAttempts", 3],
    ["resectionTrials", "maxTotalResectionTrials", 40],
    ["triangulations", "maxTriangulations", 50],
    ["jointFits", "maxJointFits", 6],
  ] as const;

  test("allows any amount of work without a limit", (): void => {
    for (const [resource] of limits) assert.equal(checkRecoverySceneBudget(work, budget, resource), undefined, resource);
  });

  test("reads each count against its own limit", (): void => {
    for (const [resource, field, spent] of limits) {
      assert.equal(checkRecoverySceneBudget(work, { ...budget, [field]: spent + 1 }, resource), undefined, `${field}: one is left`);
      const [error] = checkRecoverySceneBudget(work, { ...budget, [field]: spent }, resource)!.errors;
      assert.deepEqual(
        [error!.kind, error!.path, error!.value],
        ["scene-budget", `$input.budget.${field}`, { resource, required: spent + 1, limit: spent }],
      );
    }
  });
});
