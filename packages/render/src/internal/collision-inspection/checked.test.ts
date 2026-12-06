import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checked } from "./checked";

describe("checked", (): void => {
  test("reports a checked obligation carrying the given violations and an empty witness", (): void => {
    assert.deepEqual(checked([]), { success: true, violations: [], witness: {} });
  });

  test("keeps the violation list it was given", (): void => {
    const violations = [] as Parameters<typeof checked>[0];
    assert.equal(checked(violations).violations, violations);
  });
});
