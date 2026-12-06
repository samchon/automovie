import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanMountReachCircle } from "./prepareHumanMountReachCircle";

function at(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  turn: number,
): IAutoMovieVector3 {
  const cos: number = Math.cos(turn);
  const sin: number = Math.sin(turn);
  return {
    x: a.x + b.x * cos + c.x * sin,
    y: a.y + b.y * cos + c.y * sin,
    z: a.z + b.z * cos + c.z * sin,
  };
}

function close(p: IAutoMovieVector3, q: IAutoMovieVector3): boolean {
  return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= 1e-12;
}

describe("prepareHumanMountReachCircle", () => {
  test("recovers the centre and the two axes of a circle through three of its points", () => {
    // A tilted ellipse a + b cos(t) + c sin(t), read at three turns.
    const a = { x: 0.3, y: 1.1, z: -0.2 };
    const b = { x: 0.25, y: 0, z: 0.05 };
    const c = { x: 0, y: 0.2, z: 0.1 };
    const angles = [-0.4, 0.3, 1.2] as const;
    const circle = prepareHumanMountReachCircle(angles)([
      at(a, b, c, angles[0]),
      at(a, b, c, angles[1]),
      at(a, b, c, angles[2]),
    ]);
    assert.ok(close(circle.a, a), JSON.stringify(circle.a));
    assert.ok(close(circle.b, b), JSON.stringify(circle.b));
    assert.ok(close(circle.c, c), JSON.stringify(circle.c));
  });

  test("passes through each given point at its own turn", () => {
    const angles = [0, Math.PI / 2, Math.PI] as const;
    const points = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: -1, y: 0, z: 0 },
    ] as const;
    const { a, b, c } = prepareHumanMountReachCircle(angles)(points);
    // The unit circle about the origin in the XY plane.
    assert.ok(close(a, { x: 0, y: 0, z: 0 }));
    assert.ok(close(b, { x: 1, y: 0, z: 0 }));
    assert.ok(close(c, { x: 0, y: 1, z: 0 }));
    angles.forEach((turn: number, i: number): void => {
      assert.ok(close(at(a, b, c, turn), points[i]!));
    });
  });
});
