import type { AutoMovieHumanSide } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWalkStepFootStep } from "./IWalkStepFootStep";
import { walkStepFootWindows } from "./walkStepFootWindows";

test("keeps per-foot counts and stance ownership across overlapping flights", (): void => {
  const windows = walkStepFootWindows(
    [
      step("left", 0, 0.4),
      step("right", 0.2, 0.7),
      { ...step("left", 0.6, 1), inPlace: true },
      step("right", 0.95, 1.15),
      step("left", 1.15, 1.4),
    ],
    1.4,
    1.6,
  );

  assert.deepEqual(windows.events, [
    { name: "leftToeOff1", time: 0 },
    { name: "rightToeOff1", time: 0.2 },
    { name: "leftHeelStrike1", time: 0.4 },
    { name: "leftToeOff2", time: 0.6 },
    { name: "rightHeelStrike1", time: 0.7 },
    { name: "rightToeOff2", time: 0.95 },
    { name: "leftHeelStrike2", time: 1 },
    { name: "rightHeelStrike2", time: 1.15 },
    { name: "leftToeOff3", time: 1.15 },
    { name: "leftHeelStrike3", time: 1.4 },
    { name: "lastFootfall", time: 1.4 },
    { name: "arrive", time: 1.6 },
  ]);
  assert.deepEqual(windows.stances, [
    { side: "left", start: 0.4, end: 0.6 },
    { side: "left", start: 1, end: 1.15, inPlace: true },
    { side: "left", start: 1.4, end: 1.6 },
    { side: "right", start: 0, end: 0.2 },
    { side: "right", start: 0.7, end: 0.95 },
    { side: "right", start: 1.15, end: 1.6 },
  ]);
});

test("leaves both feet supported through an arrival with no footfall", (): void => {
  assert.deepEqual(walkStepFootWindows([], 0, 0.5), {
    events: [
      { name: "lastFootfall", time: 0 },
      { name: "arrive", time: 0.5 },
    ],
    stances: [
      { side: "left", start: 0, end: 0.5 },
      { side: "right", start: 0, end: 0.5 },
    ],
  });
});

function step(
  side: AutoMovieHumanSide,
  toeOff: number,
  heelStrike: number,
): IWalkStepFootStep {
  return {
    side,
    toeOff,
    heelStrike,
    heading: 0,
    push: -30,
    flat: {
      ankle: { x: 0, y: 0.1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}
