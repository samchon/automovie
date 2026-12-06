import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { AngleConversion } from "./AngleConversion";
import { range } from "./range";

const RAD = Math.PI / 180;

describe("range", () => {
  it("converts a clinical range to an ordered rig range in radians", () => {
    const identity = ((x: number): number => x) as AngleConversion;
    assert.deepEqual(range({ min: -20, max: 40 }, identity), [-20 * RAD, 40 * RAD]);
  });

  it("orders the ends when the rig axis runs against the clinical one", () => {
    const negate = ((x: number): number => -x) as AngleConversion;
    assert.deepEqual(range({ min: -20, max: 40 }, negate), [-40 * RAD, 20 * RAD]);
  });

  it("reads an absent axis as the zero range", () => {
    const identity = ((x: number): number => x) as AngleConversion;
    assert.deepEqual(range(null, identity), [0, 0]);
  });
});
