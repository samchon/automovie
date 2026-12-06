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

    const target = { x: 0.45, y: 1.35, z: 2.25 };
    const aimed = aim(
      {
        point: { x: -0.2, y: 1.05, z: 0.25 },
        bend: { x: -0.25, y: 0.9, z: 0.05 },
        rotation: identity,
      },
      target,
    );

    assert.ok(vclose(aimed.point, { x: -0.2, y: 1.05, z: 0.25 }, 1e-12));
    const placed = carried(aimed);
    const pointing = AutoMovieEngineQuaternion.rotateVector(placed.rotation, axis);
    const toTarget = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(target, placed.position),
    );
    assert.ok(vclose(pointing, toTarget, 1e-6));

    // Zero lever-arm offset converges in a single step to machine precision.
    const zeroSite = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
    const exact = prepareAim(zeroSite, axis)(
      {
        point: { x: -0.2, y: 1.05, z: 0.25 },
        bend: { x: -0.25, y: 0.9, z: 0.05 },
        rotation: identity,
      },
      { x: 0.45, y: 1.35, z: 0.95 },
    );
    const exactDir = AutoMovieEngineQuaternion.rotateVector(exact.rotation!, axis);
    const wantedDir = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        { x: 0.45, y: 1.35, z: 0.95 },
        { x: -0.2, y: 1.05, z: 0.25 },
      ),
    );
    assert.ok(vclose(exactDir, wantedDir, 1e-12));
  });
});
