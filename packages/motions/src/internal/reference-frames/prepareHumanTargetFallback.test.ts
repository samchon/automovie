import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanTargetFallback } from "./prepareHumanTargetFallback";

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12;

describe("prepareHumanTargetFallback", async () => {
  const base = await humanFixtureBody("m-average");
  const body = {
    ...base,
    measure: {
      ...base.measure,
      shoulderHalfWidth: 0.2,
      stature: 1.8,
      upperArm: 0.3,
      forearm: 0.25,
    },
  };
  test("places the default ahead of an unturned root at the floor, scaled by stature, arm and shoulders", () => {
    const place = prepareHumanTargetFallback(body, { height: 0.5, range: 2, lateral: 1, facing: "performer" })({
      root: { x: 1, y: 0.95, z: -1 },
      yaw: 0,
    });
    assert.ok(near(place.point.x, 1.2) && near(place.point.y, 0.9) && near(place.point.z, 0.1));
    assert.ok(near(place.normal.x, 0) && place.normal.y === 0 && near(place.normal.z, -1));
    assert.equal(place.solid, false);
  });

  test("ignores the root's height and centres a default with no lateral offset", () => {
    const place = prepareHumanTargetFallback(body, { height: 0, range: 0, facing: "up" })({
      root: { x: 3, y: 7, z: 4 },
      yaw: 0,
    });
    assert.deepEqual(place.point, { x: 3, y: 0, z: 4 });
    assert.deepEqual(place.normal, { x: 0, y: 1, z: 0 });
  });

  test("turns the place and a facing normal with the heading, keeping an upward normal", () => {
    const facing = prepareHumanTargetFallback(body, { height: 0, range: 1, facing: "performer" })({ root: { x: 0, y: 0, z: 0 }, yaw: 180 });
    assert.ok(near(facing.point.z, -0.55) && near(facing.normal.z, 1));
    const up = prepareHumanTargetFallback(body, { height: 0, range: 1, facing: "up" })({ root: { x: 0, y: 0, z: 0 }, yaw: 90 });
    assert.deepEqual(up.normal, { x: 0, y: 1, z: 0 });
    assert.ok(near(Math.hypot(up.point.x, up.point.z), 0.55));
  });
});
