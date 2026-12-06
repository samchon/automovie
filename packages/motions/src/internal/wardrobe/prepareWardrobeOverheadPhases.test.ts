import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWardrobeOverheadPhases } from "./prepareWardrobeOverheadPhases";

describe("prepareWardrobeOverheadPhases", () => {
  test("opens each cue after the authored fixed length of the one before", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    // Binary fractions sum exactly, so each gap is the authored length.
    for (const props of [
      { lift: 0.5, lower: 0.75, seat: 0.25, recover: 1 },
      { lift: 1, lower: 0.25, seat: 0.5, recover: 0.75 },
    ]) {
      const phases = prepareWardrobeOverheadPhases(
        motionActionContext(body, {}),
        props,
      );
      assert.equal(phases.time("lifted") - phases.time("lift"), props.lift);
      assert.equal(phases.time("placed") - phases.time("lifted"), props.lower);
      assert.equal(phases.time("release") - phases.time("placed"), props.seat);
      assert.equal(phases.time("relax") - phases.time("release"), props.recover);
    }
  });

  test("names the clock's end relax", async () => {
    const phases = prepareWardrobeOverheadPhases(
      motionActionContext(await humanFixtureBody("m-average"), {}),
      { lift: 0.5, lower: 0.5, seat: 0.5, recover: 0.5 },
    );
    assert.equal(phases.time("relax"), phases.time("end"));
  });
});
