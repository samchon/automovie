import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { carriedGoal } from "./carriedGoal";

describe("prepare-climb-stairs-carry/carriedGoal", () => {
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const carry = {
    point: (p: { x: number; y: number; z: number }) => ({ x: p.x + 1, y: p.y + 2, z: p.z + 3 }),
    turn,
    yaw: 90,
  };

  test("leaves a bone-attached goal untouched by reference", () => {
    const attached: IAutoMovieHumanLimbGoal = {
      on: "hips",
      point: { x: 0, y: 0, z: 0 },
      bend: { x: 0, y: 0, z: 1 },
    };
    assert.equal(carriedGoal(attached, carry), attached);
  });

  test("transforms point, bend, and rotation of a free goal through the carry", () => {
    const free: IAutoMovieHumanLimbGoal = {
      point: { x: 1, y: 0, z: 0 },
      bend: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const moved = carriedGoal(free, carry);
    assert.deepEqual(moved.point, { x: 2, y: 2, z: 3 });
    assert.deepEqual(moved.bend, { x: 1, y: 3, z: 3 });
    assert.ok(
      Math.hypot(
        moved.rotation!.x - turn.x,
        moved.rotation!.y - turn.y,
        moved.rotation!.z - turn.z,
        moved.rotation!.w - turn.w,
      ) < 1e-12,
    );
  });
});
