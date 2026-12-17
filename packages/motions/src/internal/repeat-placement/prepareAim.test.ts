import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";


import { prepareAim } from "./prepareAim";
import { prepareCarried } from "./prepareCarried";

describe("prepareAim", () => {
  test("turns the wrist goal so the carried effector's axis points directly at the target", () => {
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

    assert.ok(aimed);
    assert.ok(vclose(aimed.point, { x: -0.2, y: 1.05, z: 0.25 }, 1e-12));
    const placed = carried(aimed);
    const pointing = AutoMovieCoreQuaternion.rotateVector(placed.rotation, axis);
    const toTarget = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(target, placed.position),
    );
    assert.ok(vclose(pointing, toTarget, 1e-9));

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
    assert.ok(exact);
    const exactDir = AutoMovieCoreQuaternion.rotateVector(exact.rotation!, axis);
    const wantedDir = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        { x: 0.45, y: 1.35, z: 0.95 },
        { x: -0.2, y: 1.05, z: 0.25 },
      ),
    );
    assert.ok(vclose(exactDir, wantedDir, 1e-12));
  });

  test("a half turn keeps the authored up direction and aims forward", () => {
    const point = { x: 0, y: 0, z: 0 };
    const rotation = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(32);
    const site = { position: point, rotation };
    const axis = { x: 0, y: 0, z: 1 };
    const up = { x: 0, y: 1, z: 0 };
    const aimed = prepareAim(site, axis)({ point, bend: up }, { x: 0, y: 0, z: -1 });
    assert.ok(aimed);
    const placed = prepareCarried(site)(aimed);
    const turn = AutoMovieCoreQuaternion.rotateVector;
    assert.ok(vclose(turn(placed.rotation, axis), { x: 0, y: 0, z: -1 }, 1e-12));
    assert.ok(vclose(turn(placed.rotation, up), turn(rotation, up), 1e-12));
  });

  test("a target inside the offset or behind the ray origin cannot be aimed at", () => {
    const goal = { point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 1, z: 0 } };
    const axis = { x: 0, y: 0, z: 1 };
    const aim = prepareAim({
      position: { x: 0, y: 0.04, z: 0.08 },
      rotation: AutoMovieCoreQuaternion.identity(),
    }, axis);
    for (const distance of [0, 0.03, 0.05])
      assert.equal(aim(goal, { x: distance, y: 0, z: 0 }), undefined);
  });
});
