import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkTargetPoint } from "./prepareHumanTrunkTargetPoint";

describe("prepareHumanTrunkTargetPoint", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const standing: IAutoMovieMotionHumanPosture = context.entry.posture;

  test("puts the sternum in front of the upper back on a body facing +Z", () => {
    const sternum = prepareHumanTrunkTargetPoint(context, "sternum")(standing);
    const back = prepareHumanTrunkTargetPoint(context, "upperBack")(standing);
    assert.ok(sternum.z > back.z);
    // An adult's sternum stands between 1.0 and 1.7 m above the floor.
    assert.ok(1.0 < sternum.y && sternum.y < 1.7);
  });

  test("moves with the root one for one", () => {
    const point = prepareHumanTrunkTargetPoint(context, "sternum");
    const at = point(standing);
    const moved = point({ ...standing, root: { x: standing.root.x + 1, y: standing.root.y - 0.2, z: standing.root.z + 3 } });
    assert.ok(vclose(moved, { x: at.x + 1, y: at.y - 0.2, z: at.z + 3 }, 1e-12));
  });

  test("reads the same point however often it is read", () => {
    const point = prepareHumanTrunkTargetPoint(context, "upperBack");
    assert.deepEqual(point(standing), point(standing));
  });
});
