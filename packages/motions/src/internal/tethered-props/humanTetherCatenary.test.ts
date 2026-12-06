import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTetherCatenary } from "./humanTetherCatenary";

function polyline(points: readonly IAutoMovieVector3[]): number {
  let total: number = 0;
  for (let i: number = 1; i < points.length; ++i)
    total += Math.hypot(
      points[i]!.x - points[i - 1]!.x,
      points[i]!.y - points[i - 1]!.y,
      points[i]!.z - points[i - 1]!.z,
    );
  return total;
}

describe("humanTetherCatenary", () => {
  test("runs from the near end to the far end in their vertical plane", () => {
    const from: IAutoMovieVector3 = { x: 1, y: 2, z: -1 };
    const to: IAutoMovieVector3 = { x: 4, y: 1.5, z: 3 };
    const points: IAutoMovieVector3[] = humanTetherCatenary(from, to, 7);
    assert.deepEqual(points[0], from);
    const last: IAutoMovieVector3 = points.at(-1)!;
    assert.ok(Math.hypot(last.x - to.x, last.y - to.y, last.z - to.z) < 1e-9);
    // Every sample lies over the level run from (1, -1) toward (4, 3).
    for (const p of points) assert.ok(Math.abs((p.x - 1) * 4 - (p.z + 1) * 3) < 1e-9);
  });

  test("draws a line whose polyline length approaches its length from below", () => {
    for (const [to, length] of [
      [{ x: 3, y: 0, z: 0 }, 4],
      [{ x: 2, y: 1, z: 2 }, 5],
      [{ x: 0, y: -2, z: 1.5 }, 2.6],
    ] as const) {
      const drawn: number = polyline(humanTetherCatenary({ x: 0, y: 0, z: 0 }, to, length));
      assert.ok(drawn < length && drawn > 0.99 * length, `length ${length}: ${drawn}`);
    }
  });

  test("hangs level ends symmetrically with the low point at the middle", () => {
    const points: IAutoMovieVector3[] = humanTetherCatenary({ x: 0, y: 1, z: 0 }, { x: 2, y: 1, z: 0 }, 3);
    const n: number = points.length - 1;
    for (let k: number = 0; k <= n; ++k) assert.ok(Math.abs(points[k]!.y - points[n - k]!.y) < 1e-9);
    const low: number = Math.min(...points.map((p: IAutoMovieVector3): number => p.y));
    assert.equal(points[n / 2]!.y, low);
    assert.ok(low < 1);
  });

  test("folds a line between ends on one vertical at the depth its slack allows", () => {
    // Ends one metre apart vertically leave two metres of slack, one down and back.
    const points: IAutoMovieVector3[] = humanTetherCatenary({ x: 0, y: 3, z: 0 }, { x: 0, y: 2, z: 0 }, 3);
    assert.equal(points.length, 3);
    assert.deepEqual(points[1], { x: 0, y: 1, z: 0 });
  });
});
