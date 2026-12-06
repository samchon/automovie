import { readStrikingStanceFacing } from "./readStrikingStanceFacing";
import { STRIKING_GUARD_COUNTER_TURN } from "./STRIKING_GUARD_COUNTER_TURN";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("turns the neck and head back by half the trunk turn about their third axis", () => {
  const joints = readStrikingStanceFacing({ neck: [5, 0, 10], head: [0, 2, -4], spine: [1, 2, 3] }, 40);
  assert.deepEqual(joints.neck, [5, 0, -10]);
  assert.deepEqual(joints.head, [0, 2, -24]);
  // Other joints pass through.
  assert.deepEqual(joints.spine, [1, 2, 3]);
});

test("starts an absent neck or head from rest", () => {
  const joints = readStrikingStanceFacing({}, -30);
  assert.deepEqual(joints.neck, [0, 0, 15]);
  assert.deepEqual(joints.head, [0, 0, 15]);
});

test("limits the counter-turn to its bound either way", () => {
  const most: number = STRIKING_GUARD_COUNTER_TURN;
  assert.deepEqual(readStrikingStanceFacing({}, 4 * most).neck, [0, 0, -most]);
  assert.deepEqual(readStrikingStanceFacing({}, -4 * most).head, [0, 0, most]);
  // Exactly twice the bound reaches it.
  assert.deepEqual(readStrikingStanceFacing({}, 2 * most).neck, [0, 0, -most]);
});
