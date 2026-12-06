import type { IAutoMovieMotionClock } from "@automovie/interface";

import { readStrikingAdvancePlants } from "./readStrikingAdvancePlants";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

/** A 2 s advance: the lead foot lifts at 0.5 s, lands with the stroke at 1 s and relaxes at 1.5 s. */
const CLOCK: Pick<IAutoMovieMotionClock, "time" | "end"> = {
  end: 2,
  time: (name: string): number => ({ strokeStart: 0.5, stroke: 1, relax: 1.5 })[name]!,
};

test("keeps the rear foot planted and lifts the lead foot from the stroke's start until it lands", () => {
  assert.deepEqual(
    readStrikingAdvancePlants("left", CLOCK, false).map(({ part, start, end }) => [part, start, end]),
    [
      ["rightFoot", 0, 1],
      ["leftFoot", 0, 0.25],
      ["leftFoot", 0.5, 0.75],
    ],
  );
});

test("holds the landed lead foot through the end when the advance stays, on either lead", () => {
  const plants = readStrikingAdvancePlants("right", CLOCK, true);
  assert.deepEqual(
    plants.map(({ part, start, end }) => [part, start, end]),
    [
      ["leftFoot", 0, 1],
      ["rightFoot", 0, 0.25],
      ["rightFoot", 0.5, 1],
    ],
  );
  assert.ok(plants.every(({ kind, support }) => kind === "plant" && support.kind === "ground"));
});
