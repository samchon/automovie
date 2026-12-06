import type { IAutoMoviePathFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { filmRoutePoints } from "./filmRoutePoints";

describe("filmRoutePoints", (): void => {
  function frames(count: number): IAutoMoviePathFrame[] {
    return Array.from(
      { length: count },
      (_: unknown, index: number): IAutoMoviePathFrame => ({
        time: index / 60,
        position: { x: index, y: 0.5, z: -index },
        yawDeg: 0,
        tangent: { x: 0, y: 0, z: 1 },
      }),
    );
  }

  test("keeps every keyframe position of a short walk as a copy", (): void => {
    const walk: IAutoMoviePathFrame[] = frames(3);
    const points = filmRoutePoints(walk);
    assert.deepEqual(points, [
      { x: 0, y: 0.5, z: -0 },
      { x: 1, y: 0.5, z: -1 },
      { x: 2, y: 0.5, z: -2 },
    ]);
    assert.notEqual(points[0], walk[0]!.position);
  });

  test("keeps a lone keyframe and nothing of an empty walk", (): void => {
    assert.deepEqual(filmRoutePoints(frames(1)), [{ x: 0, y: 0.5, z: -0 }]);
    assert.deepEqual(filmRoutePoints([]), []);
  });

  test("thins a long walk to the 1,201-sample trail, both ends kept", (): void => {
    // 2,401 keyframes over 1,201 samples land on every second keyframe.
    const points = filmRoutePoints(frames(2_401));
    assert.equal(points.length, 1_201);
    assert.deepEqual(
      points.map((point): number => point.x),
      Array.from({ length: 1_201 }, (_: unknown, k: number): number => 2 * k),
    );
  });
});
