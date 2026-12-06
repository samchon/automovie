import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { preparePlace } from "./preparePlace";

test("leaves a point of the identity frame where it is", () => {
  const point = { x: 0.3, y: -0.2, z: 1 };
  const placed = preparePlace({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } })(point);
  assert.deepEqual(placed, point);
});

test("turns a point with the frame and carries it to the frame's origin", () => {
  // A quarter turn about +Y carries +X onto -Z.
  const place = preparePlace({
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  });
  const placed = place({ x: 1, y: 0, z: 0 });
  assert.ok(Math.abs(placed.x - 1) < 1e-12, `x ${placed.x}`);
  assert.ok(Math.abs(placed.y - 2) < 1e-12, `y ${placed.y}`);
  assert.ok(Math.abs(placed.z - 2) < 1e-12, `z ${placed.z}`);
});
