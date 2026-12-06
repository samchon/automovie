import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { standingTransitionCueSeconds as second } from "../../../../../test/src/support/motions/everyday/standingTransitionCueSeconds";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { standingTransitionsSquatSit } from "./standingTransitionsSquatSit";

describe("standingTransitionsSquatSit", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const squat: IAutoMovieMotionHumanPrepared = standingTransitionsSquatSit(motionActionContext(body, {}));

  test("admits its lowest pose as the decisive one and holds it three seconds before rising", () => {
    assert.equal(squat.decisive, "lowest");
    assert.ok(nclose(second(squat, "ascend") - second(squat, "lowest"), 3));
  });

  test("lets a kneel interrupt only while the squat is held", () => {
    assert.deepEqual(squat.interrupts.kneel?.[0]?.window, { start: "lowest", end: "ascend" });
  });
});
