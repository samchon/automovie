import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseShoulder } from "./prepareHumanTrunkPoseShoulder";

describe("prepareHumanTrunkPoseShoulder", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const left = prepareHumanTrunkPoseShoulder(body, "left");
  const right = prepareHumanTrunkPoseShoulder(body, "right");

  test("places the shoulders above the hips, mirrored across the sagittal plane", () => {
    const l: IAutoMovieVector3 = left(standing);
    const r: IAutoMovieVector3 = right(standing);
    // Facing +Z, the left side is +X.
    assert.ok(l.x > 0 && r.x < 0);
    assert.ok(nclose(l.x, -r.x, 1e-3) && nclose(l.y, r.y, 1e-3));
    assert.ok(l.y > standing.root.y);
  });

  test("moves a shoulder with the root and lowers it when the trunk pitches forward", () => {
    const by: IAutoMovieVector3 = { x: 1, y: 0, z: -2 };
    assert.ok(vclose(left({ ...standing, root: AutoMovieEngineVector3.add(standing.root, by) }), AutoMovieEngineVector3.add(left(standing), by), 1e-9));
    const bowed: IAutoMovieVector3 = left({ ...standing, pitch: 40 });
    assert.ok(bowed.y < left(standing).y && bowed.z > left(standing).z);
  });
});
