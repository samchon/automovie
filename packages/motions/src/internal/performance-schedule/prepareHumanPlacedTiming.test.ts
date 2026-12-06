import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanPlacedTiming } from "./prepareHumanPlacedTiming";

const MOTION = {
  end: 3,
  decisive: "hit",
  events: [
    { name: "raise", time: 0.5 },
    { name: "hit", time: 1.25 },
    { name: "hit", time: 2 },
    { name: "settle", time: 2.5 },
  ],
};

test("times what remains from the entry, events counted from it", () => {
  assert.deepEqual(prepareHumanPlacedTiming(MOTION)(1), {
    duration: 2,
    contact: "hit",
    events: [
      { name: "hit", time: 0.25 },
      { name: "hit", time: 1 },
      { name: "settle", time: 1.5 },
    ],
  });
});

test("keeps the decisive contact while its last occurrence is still ahead of the entry", () => {
  const timing = prepareHumanPlacedTiming(MOTION);
  assert.equal(timing(2).contact, "hit");
  assert.equal("contact" in timing(2.25), false);
});

test("names no contact for a motion without its decisive event", () => {
  assert.equal("contact" in prepareHumanPlacedTiming({ ...MOTION, decisive: "throw" })(0), false);
});
