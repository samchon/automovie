import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findCrossing } from "./findCrossing";

describe("findCrossing", (): void => {
  test("stops at the requested time tolerance and requires zero extra reads when already bracketed", (): void => {
    let reads: number = 0;
    const [b0, a0] = findCrossing(
      (t) => {
        ++reads;
        return t - 0.5;
      },
      [0.4995, -0.0005],
      [0.5005, 0.0005],
      0.002,
    );
    assert.equal(reads, 0, "bracket already within tolerance must not evaluate");
    assert.equal(b0, 0.4995);
    assert.equal(a0, 0.5005);

    // Step discontinuity on [0, 1] at 0.37 with width = 1/4096 takes <= 16 reads (vs 30+ to 2^-30 s).
    reads = 0;
    const [b1, a1] = findCrossing(
      (t) => {
        ++reads;
        return t < 0.37 ? -1 : 1;
      },
      [0, -1],
      [1, 1],
      1 / 4096,
    );
    assert.ok(b1 < 0.37 && a1 >= 0.37);
    assert.ok(a1 - b1 <= 1 / 4096);
    assert.ok(reads <= 20, `step crossing took ${reads} reads at 1/4096 s`);
  });
});
