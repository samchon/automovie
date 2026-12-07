import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { PALM_BREADTH } from "./PALM_BREADTH";
import { prepareLaid } from "./prepareLaid";

describe("prepareLaid", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;
  const bones = motionActionContext.prepareDisplay(body)(entry.posture).bones;
  const thigh = bones[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("lifts a prepared skin point along the normal by reach plus the palm-curve sagitta", () => {
    const half: number = (PALM_BREADTH * body.measure.hand) / 2;
    const sagitta: number = (half * half) / (2 * body.measure.thighRadius);
    const skinPoint: IAutoMovieVector3 = { x: 0.1, y: 0.6, z: 0.2 };
    const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const reachDepth: number = 0.025;
    let skinCalls: number = 0;

    const laid = prepareLaid(body, "left", {
      skin: () => {
        ++skinCalls;
        return skinPoint;
      },
      reach: () => reachDepth,
    });
    const placed = laid(entry.posture, identity, thigh, skinPoint, normal, false);
    assert.equal(skinCalls, 1);
    assert.ok(Math.abs(placed.x - skinPoint.x) < 1e-12);
    assert.ok(Math.abs(placed.y - skinPoint.y) < 1e-12);
    assert.ok(Math.abs(placed.z - (skinPoint.z + reachDepth + sagitta)) < 1e-12);

    // When slid is true, bypasses prepared.skin and casts freshly against the thigh collider.
    const slidPlaced = laid(entry.posture, identity, thigh, thigh.worldPosition, normal, true);
    assert.equal(skinCalls, 1);
    assert.ok(AutoMovieEngineVector3.distance(slidPlaced, thigh.worldPosition) > 0.01);
  });
});
