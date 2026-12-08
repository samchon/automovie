import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { standingTransitionCueSeconds as second } from "../test/motions/everyday/standingTransitionCueSeconds";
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
