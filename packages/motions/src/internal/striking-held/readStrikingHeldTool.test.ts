import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createBareStrikingTool } from "./createBareStrikingTool";
import { readStrikingHeldTool } from "./readStrikingHeldTool";

describe("readStrikingHeldTool", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("falls back to the bare striking tool for either side when no prop is named", () => {
    for (const side of ["left", "right"] as const) {
      const tool = readStrikingHeldTool(context, side);
      const bare = createBareStrikingTool(body, side);
      assert.equal(tool.side, side);
      assert.equal(tool.prop, undefined);
      assert.equal(tool.length, 0);
      assert.equal(tool.span, null);
      assert.ok(
        Math.hypot(tool.axis.x - bare.axis.x, tool.axis.y - bare.axis.y, tool.axis.z - bare.axis.z) < 1e-12,
      );
    }
  });
});
