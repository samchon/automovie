import { assert, describe, it } from "../../../../../../../test/src/support/unit";
import type { IStrideWindow } from "./IStrideWindow";
import { prepareStrideAt } from "./prepareStrideAt";

const window = (start: number): IStrideWindow => ({
  cue: "hoof",
  gait: "trot",
  times: [start, start + 1],
  phaseAt: () => 0,
  rock: () => ({ pitch: 0, roll: 0 }),
});

describe("prepareStrideAt", () => {
  it("selects the last track whose first touchdown has begun", () => {
    const strides = [window(0), window(2), window(5)];
    const at = prepareStrideAt(strides);
    assert.equal(at(-0.1), undefined);
    assert.equal(at(0), strides[0]);
    assert.equal(at(1.9), strides[0]);
    assert.equal(at(2), strides[1]);
    assert.equal(at(4.99), strides[1]);
    assert.equal(at(100), strides[2]);
  });

  it("returns the same track for repeated and reversed reads", () => {
    const strides = [window(0), window(2)];
    const at = prepareStrideAt(strides);
    const forward = [3, 1, 0.5].map(at);
    const backward = [0.5, 1, 3].map(at).reverse();
    assert.deepEqual(forward, backward);
  });
});
