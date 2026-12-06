import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionClock } from "./motionClock";
import { readAuthoredHumanPhases } from "./readAuthoredHumanPhases";

/** A 2 s clock with `a` at 0.5 s and `b` at 1.5 s; `hit` names `b`, `a` is silent. */
function phases(): IAutoMovieMotionHumanPhases<"a" | "b" | "hit" | "start" | "end"> {
  return readAuthoredHumanPhases(
    motionClock(2, [
      { name: "b", time: 1.5 },
      { name: "a", time: 0.5 },
    ]),
    { aliases: [{ name: "hit", instant: "b" }], silent: ["a"], uses: [] },
  );
}

test("reads an alias at the instant it names and every other name as itself", () => {
  const read = phases();
  assert.equal(read.end, 2);
  assert.equal(read.time("hit"), 1.5);
  assert.equal(read.time("b"), 1.5);
  assert.equal(read.time("a"), 0.5);
  assert.equal(read.time("start"), 0);
  // Halfway from 0 s to the alias's 1.5 s: the linear share and the
  // minimum-jerk share at its midpoint are both one half.
  assert.equal(read.linear("start", "hit")(0.75), 0.5);
  assert.equal(read.ratio("start", "hit")(0.75), 0.5);
  assert.equal("uses" in read, false);
});

test("lists the clock's events without the silent ones, its aliases among them by time", () => {
  assert.deepEqual(phases().events(), [
    { name: "b", time: 1.5 },
    { name: "hit", time: 1.5 },
  ]);
});
