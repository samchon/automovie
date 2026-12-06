import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { travelGait } from "./travelGait";

describe("prepare-step-locomotion/travelGait", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const gL: number = AutoMovieEngineGravity.STANDARD * body.measure.hipHeight;
  const path = [{ x: 0, y: 0, z: 2 }];

  test("converts numeric walking speed into its exact Froude number v^2 / (g L)", () => {
    const gait = travelGait(context, { mode: "walk", path, speed: 1.2 }, undefined);
    assert.ok(Math.abs(gait.froude - (1.2 ** 2) / gL) < 1e-12);
  });

  test("selects running gaits ordered slow < normal < fast by Froude number", () => {
    const slow = travelGait(context, { mode: "run", path, speed: "slow" }, undefined);
    const normal = travelGait(context, { mode: "run", path, speed: "normal" }, undefined);
    const fast = travelGait(context, { mode: "run", path, speed: "fast" }, undefined);
    assert.ok(slow.froude < normal.froude && normal.froude < fast.froude);
  });

  test("refuses non-positive speeds and walking speeds above the Fr = 0.5 transition on speed", () => {
    for (const bad of [0, -1, Math.sqrt(gL * 0.5) + 0.5]) {
      assert.throws(
        () => travelGait(context, { mode: "walk", path, speed: bad }, undefined),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.axis === "speed" &&
          error.value === bad,
      );
    }
  });
});
