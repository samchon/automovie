import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { poseInput } from "./poseInput";

test("poseInput", async (t) => {
  await t.test("carries the transform at rest", () => {
    const transform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const frame = poseInput(transform);
    assert.equal(frame.transform, transform);
    for (const rate of [frame.velocity, frame.angularVelocity, frame.acceleration])
      assert.deepEqual(rate, { x: 0, y: 0, z: 0 });
  });
});
