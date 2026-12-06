import assert from "node:assert/strict";
import { test } from "node:test";

import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import { placePinnedPhaseDurations } from "./placePinnedPhaseDurations";

/** Two indexed phases, then a fixed half second, at a tempo and hold. */
function layout(tempo: number, hold: number = 1): IPhaseTimingLayout {
  return {
    spans: [
      { opening: "a", index: 0 },
      { opening: "b", index: 1 },
      { opening: "c", duration: 0.5 },
    ],
    modifiers: { tempo, hold },
    manner: {},
  };
}

test("shortens a pinned phase to end at its pin on the unstretched clock", () => {
  // Phase a runs 0 to 1 s, so b pinned to end at 1.5 s lasts 0.5 s.
  assert.deepEqual(
    placePinnedPhaseDurations(layout(1), [1, 2], new Map([[1, 1.5]])),
    [1, 0.5],
  );
  // A pin earlier than the phase's opening leaves it no time.
  assert.deepEqual(
    placePinnedPhaseDurations(layout(1), [1, 2], new Map([[1, 0.5]])),
    [1, 0],
  );
  // Unpinned phases keep their durations.
  assert.deepEqual(placePinnedPhaseDurations(layout(1), [1, 2], new Map()), [1, 2]);
});

test("measures a pin on the shown clock when tempo stretches the phases", () => {
  // At tempo 2, a's 1 s shows over 0 to 2 s. The pin at 3 s is read on the
  // shown clock, so b keeps the shown remainder, 3 - 2 = 1 s, as its
  // duration.
  assert.deepEqual(
    placePinnedPhaseDurations(layout(2), [1, 2], new Map([[1, 3]])),
    [1, 1],
  );
});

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
  const pinned: IPhaseTimingLayout = {
    spans: [{ opening: "pin", index: 0 }],
    modifiers: { tempo: 1, hold: 1 },
    manner: {},
  };
  assert.equal(placePinnedPhaseDurations(pinned, [0], new Map([[0, 0]])), undefined);
  assert.equal(
    placePinnedPhaseDurations(pinned, [Infinity], new Map([[0, Infinity]])),
    undefined,
  );
});

test("leaves the order to admission when a span cannot scale, the clock is empty or it overflows", () => {
  assert.equal(placePinnedPhaseDurations(layout(0), [1, 2], new Map()), undefined);
  assert.equal(
    placePinnedPhaseDurations(
      { ...layout(1), spans: [{ opening: "a", index: 0 }] },
      [0],
      new Map(),
    ),
    undefined,
  );
  assert.equal(
    placePinnedPhaseDurations(layout(1), [Number.MAX_VALUE, Number.MAX_VALUE], new Map()),
    undefined,
  );
});
