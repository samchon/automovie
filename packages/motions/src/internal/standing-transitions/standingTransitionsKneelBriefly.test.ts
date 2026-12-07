import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { standingTransitionCueSeconds as second } from "../test/motions/everyday/standingTransitionCueSeconds";
import { standingTransitionsKneelBriefly } from "./standingTransitionsKneelBriefly";

describe("standingTransitionsKneelBriefly", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const plan: IAutoMovieMotionHumanPrepared = standingTransitionsKneelBriefly(motionActionContext(body, {}));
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

  test("holds 1 s on the knee, lifts it and then stands", () => {
    assert.equal(plan.ends?.kind, "standing");
    const kneeOff: number = second(plan, "kneeOff");
    assert.ok(kneeOff >= settled + 1 - 1e-9);
    assert.ok(second(plan, "stood") > kneeOff);
  });
});
