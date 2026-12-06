import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checked } from "./checked";

describe("checked", (): void => {
  test("reports a checked obligation carrying the given violations and an empty witness", (): void => {
    assert.deepEqual(checked([]), { success: true, violations: [], witness: {} });
  });

  test("keeps the violation list it was given", (): void => {
    const violations: Parameters<typeof checked>[0] = [];
    const result = checked(violations);
    assert.ok(result.success);
    assert.equal(result.violations, violations);
  });
});
