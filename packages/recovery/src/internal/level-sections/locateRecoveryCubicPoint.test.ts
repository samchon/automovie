import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { locateRecoveryCubicPoint } from "./locateRecoveryCubicPoint";
import { matchRecoveryCubicSpans } from "./matchRecoveryCubicSpans";

describe("points and copies of a cubic", (): void => {
  const bent: AutoMovieCubicBezierControls3 = [[0, 0, 0], [1, 3, 0], [4, 3, 1], [5, 0, 2]];
  const at = (t: number): AutoMovieVector3Tuple =>
    AutoMovieGeometryBernsteinAlgebra64.value(bent.map((p): AutoMovieVector3Tuple => [...p]), t);

  test("finds the parameter of a point, from the start and from a point before it", (): void => {
    for (const t of [0, 0.2, 0.5, 0.913, 1])
      for (const from of [0, t / 2])
        // The square root of a rounding is as fine as a nearest place can be told.
        assert.ok(Math.abs(locateRecoveryCubicPoint(bent, at(t), from) - t) <= 1e-7);
  });

  test("locates a cubic point with hoisted tangent and safeguarded Newton in far fewer probes than 64+53 bisections", (): void => {
    const raw: AutoMovieVector3Tuple = at(0.637);
    let reads: number = 0;
    const watched: Readonly<AutoMovieVector3Tuple> = new Proxy(raw, {
      get(target: AutoMovieVector3Tuple, prop: string | symbol): unknown {
        if (prop === "0") ++reads;
        return Reflect.get(target, prop, target);
      },
    });
    const found: number = locateRecoveryCubicPoint(bent, watched, 0);
    assert.ok(Math.abs(found - 0.637) <= 1e-10, `found=${found}`);
    // Old 64 probes + 53-bit bisection read point[0] ~115+ times;
    // 16 probes + safeguarded Newton reads point[0] <= 28 times.
    assert.ok(reads <= 28, `expected <= 28 reads of point[0], got ${reads}`);
  });

  test("knows a copy in both directions, and another line", (): void => {
    const [a, b, c, d] = bent;
    assert.equal(matchRecoveryCubicSpans(bent, [a, b, c, d], 0), 1);
    assert.equal(matchRecoveryCubicSpans(bent, [d, c, b, a], 0), -1);
    const moved: AutoMovieCubicBezierControls3 = [a, b, c, [5, 1e-9, 2]];
    assert.equal(matchRecoveryCubicSpans(bent, moved, 1e-8), 1);
    assert.equal(matchRecoveryCubicSpans(bent, moved, 1e-10), 0);
  });
});
