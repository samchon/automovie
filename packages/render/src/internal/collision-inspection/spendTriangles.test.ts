import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import { spendTriangles } from "./spendTriangles";

describe("spendTriangles", (): void => {
  test("reserves a scan's whole visit bound when it fits and leaves comparisons alone", (): void => {
    const budget: ICollisionWitnessBudget = { comparisons: 7, surfaceTriangles: 100 };
    assert.equal(spendTriangles(budget, 60), true);
    assert.equal(spendTriangles(budget, 40), true);
    assert.deepEqual(budget, { comparisons: 7, surfaceTriangles: 0 });
  });

  test("refuses a scan one visit over and reserves nothing", (): void => {
    const budget: ICollisionWitnessBudget = { comparisons: 7, surfaceTriangles: 10 };
    assert.equal(spendTriangles(budget, 11), false);
    assert.deepEqual(budget, { comparisons: 7, surfaceTriangles: 10 });
  });
});
