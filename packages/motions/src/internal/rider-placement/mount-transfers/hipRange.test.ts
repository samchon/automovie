import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { humanFixture } from "../../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { hipRange } from "./hipRange";

describe("hipRange", () => {
  test("reads one finite flexion limit for both thighs within the clinical range", async () => {
    for (const name of humanFixture.NAMES) {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
      const left: number = hipRange(body, "left");
      assert.equal(hipRange(body, "right"), left, name);
      // Active hip flexion reaches about 120 degrees (AAOS, Joint Motion:
      // Method of Measuring and Recording, 1965); the table may differ, but
      // not past a flexed or a folded hip.
      assert.ok(left > 90 && left < 150, `${name}: ${left}`);
    }
  });
});
