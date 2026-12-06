import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { displaceRecoveryGhoshApproximation } from "./displaceRecoveryGhoshApproximation";

describe("displaceRecoveryGhoshApproximation", (): void => {
  test("finds displacement along the supplied normal", (): void => {
    const found = displaceRecoveryGhoshApproximation({ value: [1, 2, 4], normal: [0, 1, 0] }, 0.5);
    assert.ok(found !== undefined && nclose(found, 2, 1e-12), "the larger root");
    const onConic = displaceRecoveryGhoshApproximation({ value: [1, 0, 0], normal: [0, 1, 0] }, 0.5);
    assert.ok(onConic !== undefined && nclose(onConic, 0, 1e-12), "already on the conic");
  });

  test("returns no displacement for a zero normal", (): void => {
    assert.equal(displaceRecoveryGhoshApproximation({ value: [1, 2, 4], normal: [0, 0, 0] }, 0.5), undefined);
  });
});
