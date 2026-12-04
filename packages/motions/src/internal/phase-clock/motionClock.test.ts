import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { motionClock } from "../../compose/internal/motionClock";

test("queries ordered instants with ordinary or prototype-like names", () => {
  const clock = motionClock(4, [
    { name: "close", time: 3 },
    { name: "__proto__", time: 1 },
    { name: "constructor", time: 1 },
    { name: "nearEnd", time: 4 + 5e-10 },
  ]);
  assert.deepEqual(clock.events(), [
    { name: "__proto__", time: 1 },
    { name: "constructor", time: 1 },
    { name: "close", time: 3 },
    { name: "nearEnd", time: 4 },
  ]);
  assert.deepEqual(
    ["close", "start", "nearEnd", "__proto__", "end", "constructor"].map(clock.time),
    [3, 0, 4, 1, 4, 1],
  );
  assert.equal(clock.linear("__proto__", "constructor")(1), 1);
  assert.equal(clock.ratio("__proto__", "close")(2), 0.5);
});

test("reads the same owned record after a legitimate rename or time change", () => {
  const given = { name: "take", time: 1 };
  const clock = motionClock(3, [given]);
  const instant = clock.instants[0]!;
  assert.notEqual(instant, given);
  instant.time = 2;
  assert.equal(clock.time("take"), 2);
  instant.name = "release";
  assert.equal(clock.time("release"), 2);
  assert.throws(() => clock.time("take"), /^Error: The clock has no instant "take"$/);
  assert.deepEqual(clock.events(), [{ name: "release", time: 2 }]);
});

test("reports the first invalid instant and still reserves the clock boundaries", () => {
  assert.throws(
    () => motionClock(1, [{ name: "end", time: -1 }]),
    /^Error: A clock names "end" once$/,
  );
  assert.throws(
    () => motionClock(1, [{ name: "early", time: -1 }, { name: "end", time: 0 }]),
    /^Error: The instant "early" lies outside the clock's duration$/,
  );
});
