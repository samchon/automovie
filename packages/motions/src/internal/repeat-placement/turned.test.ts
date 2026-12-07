import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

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

  function vnear(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
    assert.ok(Math.abs(actual.x - expected.x) < 1e-12);
    assert.ok(Math.abs(actual.y - expected.y) < 1e-12);
    assert.ok(Math.abs(actual.z - expected.z) < 1e-12);
  }

  function qnear(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
    assert.ok(Math.abs(actual.x - expected.x) < 1e-12);
    assert.ok(Math.abs(actual.y - expected.y) < 1e-12);
    assert.ok(Math.abs(actual.z - expected.z) < 1e-12);
    assert.ok(Math.abs(actual.w - expected.w) < 1e-12);
  }

  test("turns a goal's point and bend about the pivot and keeps the rest", () => {
    const goal: IAutoMovieHumanLimbGoal = {
      point: { x: 2, y: 1, z: 1 },
      bend: { x: 1, y: 2, z: 2 },
      reach: "toward",
    };
    const out = turned(goal, pivot, quarter);
    vnear(out.point, { x: 1, y: 1, z: 0 });
    vnear(out.bend, { x: 2, y: 2, z: 1 });
    assert.equal(out.reach, "toward");
  });

  test("composes the turn onto the goal's own rotation, or onto none", () => {
    const goal: IAutoMovieHumanLimbGoal = {
      point: pivot,
      bend: pivot,
    };
    qnear(turned(goal, pivot, quarter).rotation!, quarter);
    qnear(
      turned({ ...goal, rotation: quarter }, pivot, quarter).rotation!,
      { x: 0, y: 1, z: 0, w: 0 },
    );
  });
});
