import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { seatPhases } from "./seatPhases";

describe("seatPhases", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("pins prepare, seatOff, and standing at their authored seconds without publishing events", () => {
    const phases = seatPhases(context, 0.2, "standing", 0.9, 1.4);
    assert.ok(Math.abs(phases.time("prepare") - 0) < 1e-12);
    assert.ok(Math.abs(phases.time("seatOff") - 0.2) < 1e-12);
    assert.ok(Math.abs(phases.time("standing") - 0.9) < 1e-12);
    assert.ok(Math.abs(phases.end - 1.4) < 1e-12);
    assert.deepEqual(phases.events(), []);
  });

  test("supports seatContact as the arrival cue on the same clock", () => {
    const phases = seatPhases(context, 0.15, "seatContact", 0.65, 1.1);
    assert.ok(Math.abs(phases.time("seatOff") - 0.15) < 1e-12);
    assert.ok(Math.abs(phases.time("seatContact") - 0.65) < 1e-12);
    assert.ok(Math.abs(phases.end - 1.1) < 1e-12);
    assert.deepEqual(phases.events(), []);
  });
});
