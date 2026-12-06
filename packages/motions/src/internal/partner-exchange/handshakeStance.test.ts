import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { handshakeStance } from "./handshakeStance";

describe("handshakeStance", () => {
  test("stands the shoulder joint near the measured shoulder height and half width", async () => {
    for (const fixture of ["m-average", "f-small"] as const) {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(fixture);
      const stance = handshakeStance(body, "right");
      assert.ok(nclose(stance.height, body.measure.shoulderHeight, 0.06), `${fixture} ${stance.height} vs ${body.measure.shoulderHeight}`);
      assert.ok(nclose(stance.across, body.measure.shoulderHalfWidth, 0.06), `${fixture} ${stance.across} vs ${body.measure.shoulderHalfWidth}`);
      // The sternum lies on the chest's front, ahead of the shoulder joint.
      assert.ok(stance.sternum > stance.shoulder, `${fixture}`);
    }
  });

  test("mirrors the two sides of a standing body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const right = handshakeStance(body, "right");
    const left = handshakeStance(body, "left");
    assert.ok(nclose(left.height, right.height, 1e-6) && nclose(left.across, right.across, 1e-6) && nclose(left.sternum, right.sternum, 1e-9));
  });

  test("stands the larger body's shoulder higher", async () => {
    const large = handshakeStance(await humanFixtureBody("m-average"), "right");
    const small = handshakeStance(await humanFixtureBody("f-small"), "right");
    assert.ok(large.height > small.height);
  });
});
