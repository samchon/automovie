import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assembleRecoveryChart } from "./assembleRecoveryChart";

describe("assembleRecoveryChart", (): void => {
  test("returns an empty canonical registry for no charts", (): void => {
    assert.deepEqual(assembleRecoveryChart([]), {
      controlsMm: [],
      patches: [],
      diagnostics: [],
      maximumCanonicalRestrictionDifferenceMm: 0,
      sharedBoundarySpans: 0,
      unmatchedBoundarySpans: 0,
    });
  });
});
