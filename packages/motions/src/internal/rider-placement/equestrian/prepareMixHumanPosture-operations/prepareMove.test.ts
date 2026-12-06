import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareMove } from "./prepareMove";

describe("prepareMove", () => {
  it("moves a point along the straight segment between two points", () => {
    const move = prepareMove({ x: 0, y: 2, z: -4 }, { x: 4, y: 2, z: 4 });
    assert.deepEqual(move(0), { x: 0, y: 2, z: -4 });
    assert.deepEqual(move(1), { x: 4, y: 2, z: 4 });
    assert.deepEqual(move(0.25), { x: 1, y: 2, z: -2 });
  });
});
