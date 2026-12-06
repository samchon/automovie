import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { motionClockSequence } from "./motionClockSequence";

test("accumulates phase openings in order, including coincident openings", () => {
  const clock = motionClockSequence([
    { name: "open", duration: 0.25 },
    { name: "marker", duration: 0 },
    { name: "close", duration: 0.5 },
  ]);
  assert.deepEqual(clock.events(), [
    { name: "open", time: 0 },
    { name: "marker", time: 0.25 },
    { name: "close", time: 0.25 },
  ]);
  assert.equal(clock.end, 0.75);
  assert.throws(
    () => motionClockSequence([{ name: "reverse", duration: -0.5 }]),
    /phase "reverse" has a negative length/,
  );
});
