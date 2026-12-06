import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { HUMAN_TARGET_GRID_DISTANCES } from "./HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_LATERALS } from "./HUMAN_TARGET_GRID_LATERALS";
import { prepareHumanTargetGridHeight } from "./prepareHumanTargetGridHeight";
import { prepareHumanTargetGridNearest } from "./prepareHumanTargetGridNearest";

describe("prepareHumanTargetGridNearest", async () => {
  const body = await humanFixtureBody("m-average");
  const m = body.measure;
  const heightOf = prepareHumanTargetGridHeight(body);
  const arm: number = m.upperArm + m.forearm;

  test("maps exact grid heights, laterals, and distances in the posture local frame and mirrors lateral by side", () => {
    const leftReader = prepareHumanTargetGridNearest(body, "left");
    const rightReader = prepareHumanTargetGridNearest(body, "right");
    const posture = { root: { x: 1, y: 0.9, z: 2 }, yaw: 0 };

    // A point at shoulder height, +shoulderHalfWidth along +X (body left), and reach distance ahead (+Z).
    const point = {
      x: 1 + HUMAN_TARGET_GRID_LATERALS.outside * m.shoulderHalfWidth,
      y: heightOf("shoulder") * m.stature,
      z: 2 + HUMAN_TARGET_GRID_DISTANCES.reach * arm,
    };
    assert.deepEqual(leftReader(posture, point), {
      height: "shoulder",
      lateral: "outside",
      distance: "reach",
    });
    // For the right hand, +X is across the body (opposite lateral sign).
    const rightPlace = rightReader(posture, point);
    assert.equal(rightPlace.height, "shoulder");
    assert.equal(rightPlace.distance, "reach");
    assert.notEqual(rightPlace.lateral, "outside");
  });

  test("rotates world points into a turned posture heading before classifying", () => {
    const reader = prepareHumanTargetGridNearest(body, "left");
    // Yaw = 90 deg faces +X; a point ahead along +X is at distance 'reach' and lateral 'center'.
    const place = reader(
      { root: { x: 0, y: 0.9, z: 0 }, yaw: 90 },
      { x: HUMAN_TARGET_GRID_DISTANCES.reach * arm, y: heightOf("waist") * m.stature, z: 0 },
    );
    assert.deepEqual(place, {
      height: "waist",
      lateral: "center",
      distance: "reach",
    });
  });
});
