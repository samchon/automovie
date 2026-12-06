import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { HUMAN_TIMING_BASE } from "./HUMAN_TIMING_BASE";
import { HUMAN_TIMING_RATE } from "./HUMAN_TIMING_RATE";
import { humanTimingTransport } from "./humanTimingTransport";

describe("humanTimingTransport", () => {
  test("takes the base time to move no distance", () => {
    assert.equal(humanTimingTransport(0), HUMAN_TIMING_BASE);
    assert.ok(HUMAN_TIMING_BASE > 0);
  });

  test("grows linearly with the distance travelled", () => {
    const near: number = humanTimingTransport(0.2);
    const far: number = humanTimingTransport(0.8);
    assert.ok(Math.abs(far - near - HUMAN_TIMING_RATE * 0.6) < 1e-12);
    assert.ok(far > near);
  });

  test("reads a negative distance as none", () => {
    assert.equal(humanTimingTransport(-0.5), HUMAN_TIMING_BASE);
  });
});
