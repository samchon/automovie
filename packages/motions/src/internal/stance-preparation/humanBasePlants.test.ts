import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanBasePlants } from "./humanBasePlants";

test("plants both feet on the ground over the whole action by default", () => {
  assert.deepEqual(humanBasePlants(), [
    { part: "leftFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" } },
    { part: "rightFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" } },
  ]);
});

test("plants both feet over the given shares", () => {
  assert.deepEqual(
    humanBasePlants(0.25, 0.75).map(
      ({ part, start, end }: IAutoMovieMotionHumanContactWindow): readonly unknown[] => [part, start, end],
    ),
    [
      ["leftFoot", 0.25, 0.75],
      ["rightFoot", 0.25, 0.75],
    ],
  );
});
