import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { nearest } from "./nearest";

describe("nearest", () => {
  test("converges to the minimizer of a unimodal distance curve within width when unreachable", () => {
    const target: number = 0.37;
    const distance = (ratio: number): number => (ratio - target) ** 2 + 0.5;
    const width: number = 1e-6;
    const best: number = nearest(distance, width, 0.2);
    assert.ok(Math.abs(best - target) <= width, `got ${best}`);
  });

  test("stops early with a reachable witness once an evaluated point meets the limit", () => {
    let calls: number = 0;
    const distance = (ratio: number): number => {
      ++calls;
      return Math.abs(ratio - 0.5);
    };
    const witness: number = nearest(distance, 1e-9, 0.2);
    assert.ok(distance(witness) <= 0.2);
    // Initial two golden points at 0.382 and 0.618 already have distance ~0.118 <= 0.2.
    assert.equal(calls, 3);
  });
});
