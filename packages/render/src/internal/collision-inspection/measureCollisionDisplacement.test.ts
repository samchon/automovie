import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureCollisionDisplacement } from "./measureCollisionDisplacement";

test("uses the farthest matched feature and refuses unmatched snapshots", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const box = { min: origin, max: origin };
  const start = {
    points: [origin, { x: 1, y: 1, z: 1 }],
    box,
    thickness: 0,
  };
  const moved = {
    ...start,
    points: [{ x: 3, y: 4, z: 0 }, { x: 1, y: 1, z: 2 }],
  };

  assert.equal(measureCollisionDisplacement(start, moved), 5);
  assert.equal(measureCollisionDisplacement(moved, start), 5);
  assert.equal(measureCollisionDisplacement(start, start), 0);
  assert.equal(measureCollisionDisplacement(start, { ...moved, points: [] }), Infinity);
});
