import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundSweptCollision } from "./boundSweptCollision";

test("pads the exact endpoint union by half the feature displacement", () => {
  const start = {
    points: [],
    box: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
    thickness: 1,
  };
  const finish = {
    ...start,
    box: { min: { x: 1, y: -1, z: 0 }, max: { x: 3, y: 4, z: 2 } },
  };
  const expected = {
    min: { x: -2.5, y: -3.5, z: -2.5 },
    max: { x: 5.5, y: 6.5, z: 4.5 },
  };

  assert.deepEqual(boundSweptCollision(start, finish, 5), expected);
  assert.deepEqual(boundSweptCollision(finish, start, 5), expected);
  assert.deepEqual(boundSweptCollision(start, start, 0), start.box);
});

test("caps the expansion for an unmatched feature interval", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const pose = { points: [], box: { min: origin, max: origin }, thickness: 0 };
  assert.deepEqual(boundSweptCollision(pose, pose, Infinity), {
    min: { x: -1e9, y: -1e9, z: -1e9 },
    max: { x: 1e9, y: 1e9, z: 1e9 },
  });
});
