import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { sceneResponseLook } from "./sceneResponseLook";

describe("sceneResponseLook", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("prepares an overlay head-look plan with full-span inertialize cuts on stand, walk, and look", () => {
    const plan: IAutoMovieMotionHumanPrepared = sceneResponseLook(
      motionActionContext(body, {
        target: { kind: "point", at: { x: 0.4, y: 1.55, z: 1.4 }, frame: "world" },
      }),
    );
    assert.equal(plan.overlay, true);
    assert.ok(plan.end > 0.6);
    assert.deepEqual(plan.interrupts.stand?.[0]?.window, { start: 0, end: 1 });
    assert.equal(plan.interrupts.stand?.[0]?.kind, "inertialize");
    assert.deepEqual(plan.interrupts.walk?.[0]?.window, { start: 0, end: 1 });
    assert.deepEqual(plan.interrupts.look?.[0]?.window, { start: 0, end: 1 });
    assert.ok(plan.events.some(({ name }) => name === "gazeOn"));
    assert.ok(plan.events.some(({ name }) => name === "settled"));
  });
});
