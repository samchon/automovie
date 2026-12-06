import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareAim } from "./prepareAim";
import { prepareCarried } from "./prepareCarried";
import { prepareCentred } from "./prepareCentred";

describe("prepareCentred", () => {
  test("aims the base trajectory's limb goal toward the live target frame at each instant", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const site = { position: { x: 0, y: 0, z: 0.06 }, rotation: identity };
    const axis = { x: 0, y: 0, z: 1 };
    const aim = prepareAim(site, axis);
    const carried = prepareCarried(site);

    const targetPos = { x: 0.3, y: 1.4, z: 0.9 };
    const centred = prepareCentred(
      ctx,
      { type: "world", transform: { position: targetPos, rotation: identity } },
      (_posture, t) => ({
        point: { x: -0.2 + 0.1 * t, y: 1.0, z: 0.2 },
        rotation: identity,
        bend: { x: -0.35, y: 0.9, z: 0.1 },
      }),
      aim,
    );

    const goal = centred(ctx.entry.posture, 1.0);
    const placed = carried(goal);
    const dir = AutoMovieEngineQuaternion.rotateVector(placed.rotation, axis);
    const expected = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(targetPos, placed.position),
    );
    assert.ok(vclose(dir, expected, 1e-9));
  });
});
