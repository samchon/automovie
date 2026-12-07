import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { standingTransitionCueSeconds as second } from "../../../../../test/src/support/motions/everyday/standingTransitionCueSeconds";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { standingTransitionsTakeAKnee } from "./standingTransitionsTakeAKnee";

describe("standingTransitionsTakeAKnee", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const plan: IAutoMovieMotionHumanPrepared = standingTransitionsTakeAKnee(motionActionContext(body, {}));
  const settled: number = second(plan, "settled");

  test("bears on the right knee on the ground, the kneeContact cue no later than settling", () => {
    assert.ok(second(plan, "kneeContact") <= settled);
    assert.ok(
      plan.contacts.some(
        ({ part, region, kind, support }) =>
          part === "rightLowerLeg" && region === "kneeRight" && kind === "bear" && support.kind === "ground",
      ),
    );
  });

  test("holds 3 s after settling and ends kneeling, never standing again", () => {
    assert.equal(plan.ends?.kind, "kneeling");
    assert.ok(nclose(plan.end - settled, 3));
    assert.ok(!plan.events.some(({ name }) => name === "stood"));
  });
});
