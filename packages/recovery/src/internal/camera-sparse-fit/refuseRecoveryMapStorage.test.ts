import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraMapBudget } from "@automovie/interface";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { refuseRecoveryMapStorage } from "./refuseRecoveryMapStorage";

describe("refuseRecoveryMapStorage", (): void => {
  // Two cameras have 5 unknowns. Ten landmarks give 20 observations and 40
  // rows: the design holds 40 * 9 = 360 numbers, the elimination
  // 30 * 9 + 45 * 6 = 540 and the factor 5 * (10 + 5 + 5) = 100.
  const size = { cameras: 2, landmarks: 10, observations: 20 };
  const budget: IAutoMovieRecoveryCameraMapBudget = createRecoveryMapInput(1, 1).budget;

  test("refuses nothing without a limit", (): void => {
    assert.equal(refuseRecoveryMapStorage(size, budget), undefined);
  });

  test("compares the largest matrix set and the sum with their own limits", (): void => {
    for (const [field, required] of [["maxLinearEntries", 540], ["maxResidentLinearEntries", 1000]] as const) {
      assert.equal(refuseRecoveryMapStorage(size, { ...budget, [field]: required }), undefined, field);
      const [error] = refuseRecoveryMapStorage(size, { ...budget, [field]: required - 1 })!.errors;
      assert.deepEqual([error!.kind, error!.path, error!.value], ["camera-budget", `$budget.${field}`, { required, limit: required - 1 }]);
    }
  });

  test("adds what the method holds beside the damped fit", (): void => {
    assert.equal(refuseRecoveryMapStorage(size, { ...budget, maxResidentLinearEntries: 1007 }, 7), undefined);
    assert.equal(refuseRecoveryMapStorage(size, { ...budget, maxResidentLinearEntries: 1006 }, 7)!.errors[0]!.value.required, 1007);
    assert.equal(refuseRecoveryMapStorage(size, { ...budget, maxLinearEntries: 540 }, 541)!.errors[0]!.value.required, 541);
  });

  test("counts the unknowns of cameras that are partly known", (): void => {
    // Two fixed cameras leave 0 unknowns: 40 * 4 + 30 * 4 + 40 = 320 numbers.
    assert.equal(refuseRecoveryMapStorage({ ...size, unknowns: 0 }, { ...budget, maxResidentLinearEntries: 320 }), undefined);
    assert.equal(refuseRecoveryMapStorage({ ...size, unknowns: 0 }, { ...budget, maxResidentLinearEntries: 319 })!.errors[0]!.value.required, 320);
  });
});
