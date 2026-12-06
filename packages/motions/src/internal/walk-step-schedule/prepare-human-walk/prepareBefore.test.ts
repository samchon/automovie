import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanWalkFootKey } from "../../walk-foot-contacts/IHumanWalkFootKey";
import { prepareBefore } from "./prepareBefore";

function key(time: number): IHumanWalkFootKey {
  return {
    type: "stop",
    time,
    ankle: { x: 0, y: 0.08, z: time },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    toes: 0,
  };
}

const KEYS: readonly IHumanWalkFootKey[] = [key(0.2), key(0.6), key(1)];

test("reads the key at its own second", () => {
  const before: (t: number) => IHumanWalkFootKey = prepareBefore(KEYS);
  assert.equal(before(0.2), KEYS[0]);
  assert.equal(before(0.6), KEYS[1]);
  assert.equal(before(1), KEYS[2]);
});

test("reads the last key before a second between keys or after them", () => {
  const before: (t: number) => IHumanWalkFootKey = prepareBefore(KEYS);
  assert.equal(before(0.4), KEYS[0]);
  assert.equal(before(0.9), KEYS[1]);
  assert.equal(before(3), KEYS[2]);
});

test("reads the first key before every key", () => {
  assert.equal(prepareBefore(KEYS)(0), KEYS[0]);
});
