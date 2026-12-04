import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { placePinnedPhaseDurations } from "./preparePhaseTiming";

test("subtracts the accumulated stretched time at each fixed ending", () => {
  const result = placePinnedPhaseDurations(
    {
      spans: [
        { opening: "start", duration: 0.1 },
        { opening: "first", index: 0 },
        { opening: "held", index: 1 },
        { opening: "last", index: 2 },
      ],
      modifiers: { tempo: 1.25, hold: 0.75 },
      manner: { holds: ["held", "first"], fixed: ["first", "last"] },
    },
    [0.3, 0.3, 0.7],
    new Map([[0, 0.3], [2, 0.7]]),
  );
  // The first pin opens at 0.125 s. The hold then adds 0.225 s before the last pin.
  assert.deepEqual(result, [0.175, 0.3, 0.17499999999999993]);
});

test("keeps coincident openings and zeroes a pin already behind the clock", () => {
  const result = placePinnedPhaseDurations(
    {
      spans: [
        { opening: "start", duration: 0 },
        { opening: "lead", index: 0 },
        { opening: "late", index: 1 },
        { opening: "later", index: 2 },
      ],
      modifiers: { tempo: 1, hold: 1 },
      manner: {},
    },
    [0.75, 0.5, 1.25],
    new Map([[1, 0.5], [2, 1.25]]),
  );
  assert.deepEqual(result, [0.75, 0, 0.5]);
});

test("leaves exceptional provisional arithmetic to the ordinary clock admission", () => {
  const layout = {
    spans: [{ opening: "pin", index: 0 }],
    modifiers: { tempo: 1, hold: 1 },
    manner: {},
  };
  assert.equal(placePinnedPhaseDurations(layout, [0], new Map([[0, 0]])), undefined);
  assert.equal(
    placePinnedPhaseDurations(layout, [Infinity], new Map([[0, Infinity]])),
    undefined,
  );
});
