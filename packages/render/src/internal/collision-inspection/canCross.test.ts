import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { canCross } from "./canCross";

const box = { low: [0, 0, 0], high: [1, 1, 1] };

test("a ray toward plus x crosses a box the point is level with and not right of", () => {
  assert.equal(canCross(box, { x: -5, y: 0.5, z: 0.5 }), true);
  assert.equal(canCross(box, { x: 1, y: 0, z: 1 }), true);
  assert.equal(canCross(box, { x: 0.5, y: 0.5, z: 0.5 }), true);
});

test("a point right of the box, or beyond its y or z extent, cannot cross", () => {
  assert.equal(canCross(box, { x: 1.5, y: 0.5, z: 0.5 }), false);
  assert.equal(canCross(box, { x: -5, y: 1.5, z: 0.5 }), false);
  assert.equal(canCross(box, { x: -5, y: 0.5, z: -0.5 }), false);
});
