import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";
import { prepareHumanTrunkPoseTwist } from "./prepareHumanTrunkPoseTwist";
import { prepareHumanTrunkPoseTwistRoom } from "./prepareHumanTrunkPoseTwistRoom";

describe("prepareHumanTrunkPoseTwist", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const weights: IHumanTrunkPoseSpinal = { lumbar: 0.4, thoracic: 0.6, cervical: 0 };
  const upright: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { spine: [3, 1, 0], neck: [2, 0, 0] },
    limbs: {},
  };
  const yawOf = (posture: IAutoMovieMotionHumanPosture, bone: "spine" | "chest" | "neck" | "head"): number =>
    posture.joints[bone]?.[2] ?? 0;
  const twist = prepareHumanTrunkPoseTwist(body, weights, false);

  test("shares a yaw over the lumbar and thoracic joints by their weights, either side", () => {
    for (const yaw of [20, -20]) {
      const turned: IAutoMovieMotionHumanPosture = twist(upright, yaw);
      assert.ok(nclose(yawOf(turned, "spine"), 0.4 * yaw, 1e-12));
      assert.ok(nclose(yawOf(turned, "chest"), 0.6 * yaw, 1e-12));
      // The other axes and every other joint pass through.
      assert.deepEqual(turned.joints.spine!.slice(0, 2), [3, 1]);
      assert.deepEqual(turned.joints.neck, upright.joints.neck);
      assert.equal(turned.joints.head, undefined);
    }
  });

  test("gives the share a joint's room cannot take to the other, summing to the yaw", () => {
    const spineRoom: number = prepareHumanTrunkPoseRoom(body, "spine", 2)(0, 1);
    const chestRoom: number = prepareHumanTrunkPoseRoom(body, "chest", 2)(0, 1);
    const total: number = prepareHumanTrunkPoseTwistRoom(body, weights)(upright, 1);
    assert.ok(nclose(total, spineRoom + chestRoom, 1e-12));
    const yaw: number = 0.95 * total;
    let spine: number = 0.4 * yaw;
    let chest: number = 0.6 * yaw;
    if (chest > chestRoom) [chest, spine] = [chestRoom, yaw - chestRoom];
    else if (spine > spineRoom) [spine, chest] = [spineRoom, yaw - spineRoom];
    const filled: IAutoMovieMotionHumanPosture = twist(upright, yaw);
    assert.ok(nclose(yawOf(filled, "spine"), spine, 1e-9));
    assert.ok(nclose(yawOf(filled, "chest"), chest, 1e-9));
    assert.ok(nclose(yawOf(filled, "spine") + yawOf(filled, "chest"), yaw, 1e-9));
  });

  test("turns the neck and the head back half the twist each when righting", () => {
    const righted: IAutoMovieMotionHumanPosture = prepareHumanTrunkPoseTwist(body, weights, true)(upright, 20);
    assert.ok(nclose(yawOf(righted, "spine") + yawOf(righted, "chest"), 20, 1e-12));
    assert.ok(nclose(yawOf(righted, "neck"), -10, 1e-12));
    assert.ok(nclose(yawOf(righted, "head"), -10, 1e-12));
    assert.deepEqual(righted.joints.neck!.slice(0, 2), [2, 0]);
  });

  test("reads the joints' ranges once at preparation", () => {
    let reads: number = 0;
    const bones = new Proxy(body.bones, {
      get(target, key, receiver) {
        ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const prepared = prepareHumanTrunkPoseTwist({ ...body, bones }, weights, true);
    const fixed: number = reads;
    for (const yaw of [20, -15, 20, 5]) prepared(upright, yaw);
    assert.equal(reads, fixed);
  });
});
