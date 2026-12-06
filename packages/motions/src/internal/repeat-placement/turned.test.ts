import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { turned } from "./turned";

describe("turned", () => {
  // A quarter turn about +y carries +x onto -z.
  const quarter: IAutoMovieQuaternion = {
    x: 0,
    y: Math.SQRT1_2,
    z: 0,
    w: Math.SQRT1_2,
  };
  const pivot: IAutoMovieVector3 = { x: 1, y: 0, z: 1 };

  function close(
    actual: IAutoMovieVector3 | IAutoMovieQuaternion,
    expected: IAutoMovieVector3 | IAutoMovieQuaternion,
  ): void {
    for (const [key, value] of Object.entries(expected))
      assert.ok(
        Math.abs((actual as unknown as Record<string, number>)[key]! - value) <
          1e-12,
        `${key}: ${(actual as unknown as Record<string, number>)[key]} against ${value}`,
      );
  }

  test("turns a goal's point and bend about the pivot and keeps the rest", () => {
    const goal: IAutoMovieHumanLimbGoal = {
      point: { x: 2, y: 1, z: 1 },
      bend: { x: 1, y: 2, z: 2 },
      reach: "toward",
    };
    const out = turned(goal, pivot, quarter);
    close(out.point, { x: 1, y: 1, z: 0 });
    close(out.bend, { x: 2, y: 2, z: 1 });
    assert.equal(out.reach, "toward");
  });

  test("composes the turn onto the goal's own rotation, or onto none", () => {
    const goal: IAutoMovieHumanLimbGoal = {
      point: pivot,
      bend: pivot,
    };
    close(turned(goal, pivot, quarter).rotation!, quarter);
    close(
      turned({ ...goal, rotation: quarter }, pivot, quarter).rotation!,
      { x: 0, y: 1, z: 0, w: 0 },
    );
  });
});
