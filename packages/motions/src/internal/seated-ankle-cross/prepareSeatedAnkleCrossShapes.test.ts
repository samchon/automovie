import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { ISeatedAnkleCrossShape } from "./ISeatedAnkleCrossShape";
import { prepareSeatedAnkleCrossShapes } from "./prepareSeatedAnkleCrossShapes";

describe("prepareSeatedAnkleCrossShapes", () => {
  const BONES: readonly AutoMovieHumanoidBone[] = ["leftUpperLeg", "leftLowerLeg", "leftFoot"];
  const frames = (body: IAutoMovieMotionHumanBody, flexion: number): IAutoMovieResolvedBones =>
    preparePoseBones(body)(
      prepareResolveHumanPosture(body)({
        root: { x: 0, y: 0.9, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: { leftUpperLeg: [flexion, 0, 0], leftLowerLeg: [flexion, 0, 0] },
        limbs: {},
      }).pose,
    );

  test("binds each requested collider once, in slot order, to the same shape it reads", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const reader = prepareSeatedAnkleCrossShapes(body, BONES);
    const rows: ISeatedAnkleCrossShape[] = reader.read(frames(body, 0));
    assert.equal(rows.length, reader.shapes.length);
    assert.deepEqual(
      rows.map((row) => row.slot),
      reader.shapes.map((_, slot) => slot),
    );
    for (const row of rows) {
      assert.equal(reader.shapes[row.slot], row.shape);
      assert.ok(BONES.includes(row.bone));
    }
    // A second pose reuses every slot and binds nothing more.
    const count: number = reader.shapes.length;
    const again: ISeatedAnkleCrossShape[] = reader.read(frames(body, 60));
    assert.equal(reader.shapes.length, count);
    assert.deepEqual(
      again.map((row) => row.slot),
      rows.map((row) => row.slot),
    );
  });

  test("bounds each collider about its world pose", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    for (const row of prepareSeatedAnkleCrossShapes(body, BONES).read(frames(body, 45))) {
      const { min, max } = row.bounds;
      assert.ok(min.x <= max.x && min.y <= max.y && min.z <= max.z);
      // The collider's bone-frame origin lies within its segment's reach of the bounds.
      const centre = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 };
      const distance: number = Math.hypot(
        centre.x - row.pose.position.x,
        centre.y - row.pose.position.y,
        centre.z - row.pose.position.z,
      );
      assert.ok(distance < body.measure.thigh + body.measure.shank, `${row.bone} ${distance}`);
    }
  });
});
