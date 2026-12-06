import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { bisectCatchSphereHandOffset } from "./bisectCatchSphereHandOffset";

describe("bisectCatchSphereHandOffset", () => {
  test("returns the first offset at or beyond the crossing, within 1e-8", () => {
    const crossing: number = 0.0371;
    const offset = bisectCatchSphereHandOffset((x) => x - crossing, 0, 0.1);
    assert.ok(offset !== undefined && offset >= crossing && offset - crossing <= 1e-8, `${offset}`);
  });

  test("refuses a bracket whose inner end is not inside or whose outer end is not outside", () => {
    assert.equal(bisectCatchSphereHandOffset((x) => x - 0.05, 0.06, 0.1), undefined);
    assert.equal(bisectCatchSphereHandOffset((x) => x - 0.05, 0, 0.04), undefined);
  });

  test("reads the signed distance a bounded number of times", () => {
    let reads: number = 0;
    bisectCatchSphereHandOffset((x) => (++reads, x - 0.5), 0, 1);
    // Two bracket reads, then one per halving down to 1e-8: ceil(log2(1e8)) = 27.
    assert.equal(reads, 2 + 27);
  });
});
