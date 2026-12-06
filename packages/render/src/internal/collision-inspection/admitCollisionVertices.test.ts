import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import { admitCollisionVertices } from "./admitCollisionVertices";

describe("admitCollisionVertices", (): void => {
  test("charges a whole buffer that fits, down to an exact zero", (): void => {
    const budget: ICollisionSurfaceBudget = { posedVertices: 10 };
    assert.equal(admitCollisionVertices(budget, 4), true);
    assert.equal(budget.posedVertices, 6);
    assert.equal(admitCollisionVertices(budget, 6), true);
    assert.equal(budget.posedVertices, 0);
    assert.equal(admitCollisionVertices(budget, 0), true);
  });

  test("refuses a buffer one vertex over and charges nothing for it", (): void => {
    const budget: ICollisionSurfaceBudget = { posedVertices: 5 };
    assert.equal(admitCollisionVertices(budget, 6), false);
    assert.equal(budget.posedVertices, 5);
  });
});
