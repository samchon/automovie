import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanTraceLimits } from "./humanTraceLimits";

describe("humanTraceLimits", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("reads positive trace velocity and acceleration limits and reports both uses", () => {
    const { limit, uses } = humanTraceLimits(context);
    assert.ok(limit.velocity > 0);
    assert.ok(limit.acceleration > 0);
    assert.deepEqual(
      uses.map(({ key }) => key),
      ["trace.velocity", "trace.acceleration"],
    );
    assert.equal(uses[0]!.value, limit.velocity);
    assert.equal(uses[1]!.value, limit.acceleration);
  });
});
