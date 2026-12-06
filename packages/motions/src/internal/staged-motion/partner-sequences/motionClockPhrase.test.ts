import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { motionClockPhrase } from "./motionClockPhrase";

describe("motionClockPhrase", () => {
  test("places each phase boundary at the running sum of the phase lengths", () => {
    const clock = motionClockPhrase({ prepare: 0.3, delay: 0.1, attack: 0.25, follow: 0.05, hold: 0.2, retract: 0.4 });
    assert.equal(clock.time("ready"), 0.3);
    assert.equal(clock.time("strokeStart"), 0.3 + 0.1);
    assert.equal(clock.time("stroke"), 0.3 + 0.1 + 0.25);
    assert.equal(clock.time("strokeEnd"), 0.3 + 0.1 + 0.25 + 0.05);
    assert.equal(clock.time("relax"), 0.3 + 0.1 + 0.25 + 0.05 + 0.2);
    assert.equal(clock.end, 0.3 + 0.1 + 0.25 + 0.05 + 0.2 + 0.4);
  });

  test("gives absent delay, follow and hold no length", () => {
    const clock = motionClockPhrase({ prepare: 0.2, attack: 0.3, retract: 0.5 });
    assert.equal(clock.time("strokeStart"), clock.time("ready"));
    assert.equal(clock.time("strokeEnd"), clock.time("stroke"));
    assert.equal(clock.time("relax"), clock.time("stroke"));
    assert.equal(clock.end, 1);
  });

  test("refuses a negative phase", () => {
    assert.throws(() => motionClockPhrase({ prepare: 0.2, attack: 0.3, hold: -0.1, retract: 0.5 }), /negative length/);
  });
});
