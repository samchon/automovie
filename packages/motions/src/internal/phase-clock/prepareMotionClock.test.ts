import type { IAutoMovieMotionClock } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionClock } from "./motionClock";
import { prepareMotionClock } from "./prepareMotionClock";

test("binds a window's uniform and minimum-jerk readers to its instants' seconds", () => {
  // From 0.5 s to 2.5 s, 1 s is a quarter in: the quintic gives 53/512.
  const window = prepareMotionClock(
    motionClock(3, [
      { name: "reach", time: 0.5 },
      { name: "hold", time: 2.5 },
    ]),
    "reach",
    "hold",
  );
  assert.equal(window.linear(1), 0.25);
  assert.equal(window.progress(1), 53 / 512);
});

test("reads through an authored clock's own timing law", () => {
  const read: string[] = [];
  const authored: Pick<IAutoMovieMotionClock, "linear" | "ratio"> = {
    linear: (start: string, end: string) => {
      read.push(`linear ${start} ${end}`);
      return (): number => 0.75;
    },
    ratio: (start: string, end: string) => {
      read.push(`ratio ${start} ${end}`);
      return (): number => 0.5;
    },
  };
  const window = prepareMotionClock(authored, "open", "close");
  assert.deepEqual(read, ["linear open close", "ratio open close"]);
  assert.equal(window.linear(3), 0.75);
  assert.equal(window.progress(3), 0.5);
  assert.equal(read.length, 2);
});
