import assert from "node:assert/strict";
import { test } from "node:test";

import { MOTION_CLOCK_END } from "./MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";
import { readHumanReachPhaseInstant } from "./readHumanReachPhaseInstant";

test("names a reach's instants by the stroke clock's phase boundaries", () => {
  assert.equal(readHumanReachPhaseInstant("start"), MOTION_CLOCK_START);
  assert.equal(readHumanReachPhaseInstant("approach"), "strokeStart");
  assert.equal(readHumanReachPhaseInstant("contact"), "stroke");
  assert.equal(readHumanReachPhaseInstant("release"), "strokeEnd");
  assert.equal(readHumanReachPhaseInstant("end"), MOTION_CLOCK_END);
});

test("passes an authored phase instant through unchanged", () => {
  for (const instant of ["strokeStart", "hold", "peak.end"])
    assert.equal(readHumanReachPhaseInstant(instant), instant);
});
