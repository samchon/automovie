import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { influenceKeyTimes } from "./influenceKeyTimes";

test("keys a change that follows nothing at its opening, its ramps' ends and its closing", (): void => {
  assert.deepEqual(influenceKeyTimes({ start: 1, end: 3, rise: 0.5, fall: 0.25, peak: 1 }, false), [
    { type: "stop", time: 1 },
    { type: "stop", time: 1.5 },
    { type: "stop", time: 2.75 },
    { type: "stop", time: 3 },
  ]);
});

test("passes through evenly spaced seconds no more than a tenth apart on a live plateau", (): void => {
  const keys = influenceKeyTimes({ start: 0, end: 1.5, rise: 0.25, fall: 0.25, peak: 1 }, true);
  // A plateau of 1 s holds floor(1 / 0.1) = 10 passes, eleven equal gaps.
  const passes = keys.filter((key) => key.type === "pass").map((key) => key.time);
  assert.equal(passes.length, 10);
  passes.forEach((time: number, i: number) => assert.ok(Math.abs(time - (0.25 + (i + 1) / 11)) < 1e-12));
  assert.deepEqual(keys[0], { type: "stop", time: 0 });
  assert.deepEqual(keys.at(-1), { type: "stop", time: 1.5 });
});

test("keys a ramp without length once, at the window's own end", (): void => {
  assert.deepEqual(influenceKeyTimes({ start: 1, end: 2, rise: 0, fall: 0, peak: 1 }, false), [
    { type: "stop", time: 1 },
    { type: "stop", time: 2 },
  ]);
});
