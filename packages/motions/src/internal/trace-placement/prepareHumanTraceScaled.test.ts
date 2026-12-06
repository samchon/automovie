import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanTraceScaled } from "./prepareHumanTraceScaled";

describe("prepareHumanTraceScaled", () => {
  test("scales a point about the pivot in the XZ plane, its height kept", () => {
    const scaled = prepareHumanTraceScaled({ x: 1, y: 5, z: -1 }, 2);
    assert.deepEqual(scaled({ x: 2, y: 0.3, z: 0 }), { x: 3, y: 0.3, z: 1 });
  });

  test("leaves the pivot in place and every point at scale 1", () => {
    const pivot = { x: 1, y: 0, z: 2 };
    assert.deepEqual(prepareHumanTraceScaled(pivot, 3)(pivot), pivot);
    assert.deepEqual(prepareHumanTraceScaled(pivot, 1)({ x: -4, y: 1, z: 7 }), { x: -4, y: 1, z: 7 });
  });
});
