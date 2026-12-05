import { assert, describe, test } from "../../../../../test/src/support/unit";

import { motionClockRepeat } from "./motionClockRepeat";
import { motionClockSequence } from "./motionClockSequence";
import { partitionHumanPhaseDuration } from "./partitionHumanPhaseDuration";

describe("motion clock phase layout", () => {
  test("numbers repeated phases and retains a zero-length marker in each repetition", () => {
    const span = [
      { name: "open", duration: 0.25 },
      { name: "marker", duration: 0 },
      { name: "close", duration: 0.5 },
    ];
    assert.deepEqual(motionClockRepeat(span, 2), [
      { name: "open1", duration: 0.25 },
      { name: "marker1", duration: 0 },
      { name: "close1", duration: 0.5 },
      { name: "open2", duration: 0.25 },
      { name: "marker2", duration: 0 },
      { name: "close2", duration: 0.5 },
    ]);
    assert.throws(() => motionClockRepeat(span, 0), /positive whole number/);
  });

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

  test("converts each share independently without normalizing their sum", () => {
    assert.deepEqual(partitionHumanPhaseDuration(4, [0, 0.25, 1.5, 0.5]), [
      0,
      1,
      6,
      2,
    ]);
    assert.deepEqual(partitionHumanPhaseDuration(4, []), []);
  });
});
