import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { surfaceSwimCrawlDepth } from "./surfaceSwimCrawlDepth";

describe("surfaceSwimCrawlDepth", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry.posture;
  const hipOffset = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });

  test("caps hip depth at half the chest depth and stays invariant under root translation", () => {
    const depth = surfaceSwimCrawlDepth(body, entry, hipOffset, turn);
    assert.ok(depth <= body.measure.chestDepth / 2 + 1e-12);
    const shifted = surfaceSwimCrawlDepth(
      body,
      { ...entry, root: { x: entry.root.x + 5, y: entry.root.y + 3, z: entry.root.z - 2 } },
      hipOffset,
      turn,
    );
    assert.ok(Math.abs(shifted - depth) < 1e-9);
  });
});
