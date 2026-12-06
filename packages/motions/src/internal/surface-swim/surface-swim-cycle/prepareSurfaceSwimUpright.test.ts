import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";
import { prepareSurfaceSwimUpright } from "./prepareSurfaceSwimUpright";

describe("prepareSurfaceSwimUpright", () => {
  test("sets the root height so the mouth clears the water by 5 cm, leaving the rest of the posture", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const mouth = prepareHumanTrunkRegion({ body, region: "mouth" });
    for (const water of [0, 1.1, -0.4]) {
      const written: IAutoMovieMotionHumanPosture = prepareSurfaceSwimUpright(body, entry, water)(entry, 0);
      assert.ok(nclose(mouth(written).point.y, water + 0.05, 1e-9), `${water}`);
      assert.equal(written.root.x, entry.root.x);
      assert.equal(written.root.z, entry.root.z);
      assert.equal(written.joints, entry.joints);
    }
  });

  test("writes one height into every posture it is given", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const write = prepareSurfaceSwimUpright(body, entry, 0.5);
    const moved: IAutoMovieMotionHumanPosture = { ...entry, root: { x: 3, y: -2, z: 1 } };
    assert.deepEqual(write(moved, 0.5).root, { x: 3, y: write(entry, 0).root.y, z: 1 });
  });
});
