import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isRecoveryCameraArithmeticOverflow } from "./isRecoveryCameraArithmeticOverflow";

describe("isRecoveryCameraArithmeticOverflow", (): void => {
  test("detects only an overflowed magnitude", (): void => {
    assert.deepEqual(
      [Infinity, -Infinity, Number.MAX_VALUE * 2, Number.MAX_VALUE, -Number.MAX_VALUE, 0, -0].map(isRecoveryCameraArithmeticOverflow),
      [true, true, true, false, false, false, false],
    );
  });
});
