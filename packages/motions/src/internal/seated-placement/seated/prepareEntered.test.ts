import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareEntered } from "./prepareEntered";

describe("seated/prepareEntered", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;

  test("resolves symmetric standing palm slides equally for left and right hands", () => {
    const slide = prepareEntered(body, entry.pose);
    const left: number = slide("left");
    const right: number = slide("right");
    assert.ok(Math.abs(left - right) < 1e-4, `left=${left}, right=${right}`);
  });
});
