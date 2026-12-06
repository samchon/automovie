import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { prepareHumanCprChestResponse } from "./prepareHumanCprChestResponse";

describe("prepareHumanCprChestResponse", () => {
  test("lies through exactly the compression window it is given", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const seconds of [2, 7.5]) {
      const motion = prepareHumanCprChestResponse(
        motionActionContext<AutoMovieMotionHumanTasks.ICprChestResponse>(body, { by: { type: "root" }, depth: 0.05, seconds }),
      );
      assert.ok(nclose(motion.end, seconds), `${motion.end}`);
    }
  });
});
