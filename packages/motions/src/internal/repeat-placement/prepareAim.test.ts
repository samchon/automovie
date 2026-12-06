import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareAim } from "./prepareAim";
import { prepareCarried } from "./prepareCarried";

describe("prepareAim", () => {
  test("iteratively turns the wrist goal so the carried effector's axis points directly at the target", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const site = { position: { x: 0, y: 0.04, z: 0.08 }, rotation: identity };
    const axis = { x: 0, y: 0, z: 1 };
    const aim = prepareAim(site, axis);
    const carried = prepareCarried(site);

    const target = { x: 0.45, y: 1.35, z: 0.95 };
    const aimed = aim(
      { point: { x: -0.2, y: 1.05, z: 0.25 }, rotation: identity },
      target,
    );

    assert.ok(vclose(aimed.point, { x: -0.2, y: 1.05, z: 0.25 }, 1e-12));
    const placed = carried(aimed);
    const pointing = AutoMovieEngineQuaternion.rotateVector(placed.rotation, axis);
    const toTarget = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(target, placed.position),
    );
    assert.ok(vclose(pointing, toTarget, 1e-9));
  });
});
