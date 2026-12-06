import type { IAutoMovieMotionClock } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionClock } from "./motionClock";
import { prepareHumanPhaseAliases } from "./prepareHumanPhaseAliases";

/** A one-second clock naming the given instants, one each tenth of a second. */
function clock(...names: string[]): IAutoMovieMotionClock {
  return motionClock(
    1,
    names.map((name: string, i: number) => ({ name, time: (i + 1) / 10 })),
  );
}

/** Whether a call refuses the added name on the given axis. */
function refuses(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis;
}

test("names the clock instant each added name stands for, in the order given", () => {
  assert.deepEqual(
    prepareHumanPhaseAliases(
      "names",
      { contact: "touch", release: "letGo" },
      clock("stroke"),
      ["approach"],
      (instant: string): string => `${instant}@clock`,
    ),
    [
      { name: "touch", instant: "contact@clock" },
      { name: "letGo", instant: "release@clock" },
    ],
  );
});

test("refuses a name the clock, the phases, the bounds or an earlier name already takes", () => {
  const read = (names: Record<string, string | undefined>): unknown =>
    prepareHumanPhaseAliases("names", names, clock("stroke"), ["approach"], (i: string) => i);
  // The clock's own instant, a phase instant, its start and end bounds.
  assert.throws(() => read({ contact: "stroke" }), refuses("names.contact"));
  assert.throws(() => read({ contact: "approach" }), refuses("names.contact"));
  assert.throws(() => read({ contact: "start" }), refuses("names.contact"));
  assert.throws(() => read({ contact: "end" }), refuses("names.contact"));
  // The second use of one name is refused on the second instant.
  assert.throws(() => read({ contact: "touch", release: "touch" }), refuses("names.release"));
  // An instant given without a name.
  assert.throws(() => read({ contact: undefined }), refuses("names.contact"));
});
