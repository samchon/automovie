import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";

describe("resolveRecoveryPhotoLensModel", (): void => {
  /** Models with coefficients of real lenses and the largest ray radius that they serve. */
  const cases: readonly [IRecoveryPhotoLensModel.Id, readonly number[], number][] = [
    ["pinhole", [], 1],
    ["brown", [-0.08, 0.02, 0.003, -0.004], 0.5],
    ["brown-conrady", [-0.08, 0.02, 0.003, -0.004, 0.01], 0.5],
    ["fisheye", [0.03, -0.01, 0.004, -0.001], 8],
  ];

  function rays(radius: number): AutoMovieVector2Tuple[] {
    return Array.from({ length: 200 }, (_, i: number): AutoMovieVector2Tuple => {
      const r: number = radius * Math.sqrt((i + 0.5) / 200);
      return [r * Math.cos(2.4 * i), r * Math.sin(2.4 * i)];
    });
  }

  test("differentiates every model by the ray and by every coefficient", (): void => {
    // Central differences: truncation h^2 and cancellation epsilon / h, both near 1e-10.
    const h: number = 1e-5;
    for (const [id, values, radius] of cases) {
      const model: IRecoveryPhotoLensModel = resolveRecoveryPhotoLensModel(id);
      assert.equal(model.coefficients.length, values.length);
      const difference = (at: (step: number) => [number, number, readonly number[]]): AutoMovieVector2Tuple => {
        const plus: AutoMovieVector2Tuple = [0, 0];
        const minus: AutoMovieVector2Tuple = [0, 0];
        model.distort(...at(h), plus);
        model.distort(...at(-h), minus);
        return [(plus[0] - minus[0]) / (2 * h), (plus[1] - minus[1]) / (2 * h)];
      };
      for (const [x, y] of rays(radius)) {
        const { ray, coefficients } = model.differentiate(x, y, values);
        const byX: AutoMovieVector2Tuple = difference((step) => [x + step, y, values]);
        const byY: AutoMovieVector2Tuple = difference((step) => [x, y + step, values]);
        for (const [k, value] of [byX[0], byY[0], byX[1], byY[1]].entries()) assert.ok(Math.abs(ray[k]! - value) < 1e-9, id);
        for (let k: number = 0; k < values.length; ++k) {
          const by: AutoMovieVector2Tuple = difference((step) => [x, y, values.map((value, j) => value + (j === k ? step : 0))]);
          assert.ok(Math.abs(coefficients[0][k]! - by[0]) < 1e-9 && Math.abs(coefficients[1][k]! - by[1]) < 1e-9, `${id} ${k}`);
        }
      }
    }
  });

  test("bounds the slope of every model from below", (): void => {
    for (const [id, values, radius] of cases) {
      const model: IRecoveryPhotoLensModel = resolveRecoveryPhotoLensModel(id);
      const bound: number = model.slope(radius, values);
      assert.ok(bound > 0, id);
      for (const [x, y] of rays(radius)) {
        const [a, b, c, d] = model.differentiate(x, y, values).ray;
        assert.ok((a + d) / 2 - Math.hypot((a - d) / 2, (b + c) / 2) >= bound, id);
      }
    }
    // t - t^3 / 2 turns back at t = sqrt(2 / 3), which is the ray radius tan(0.8165) = 1.064.
    const fisheye: IRecoveryPhotoLensModel = resolveRecoveryPhotoLensModel("fisheye");
    assert.ok(fisheye.slope(1.06, [-0.5, 0, 0, 0]) > 0);
    assert.equal(fisheye.slope(1.07, [-0.5, 0, 0, 0]), 0);
    assert.equal(fisheye.slope(Infinity, [0, 0, 0, 0]), 0);
  });

  test("maps a fisheye ray by its angle", (): void => {
    const image: AutoMovieVector2Tuple = [0, 0];
    resolveRecoveryPhotoLensModel("fisheye").distort(3, 3, [0, 0, 0, 0], image);
    assert.ok(Math.abs(Math.hypot(...image) - Math.atan(Math.hypot(3, 3))) < 1e-15);
    resolveRecoveryPhotoLensModel("fisheye").distort(0, 0, [0.1, 0, 0, 0], image);
    assert.deepEqual(image, [0, 0]);
  });

  test("returns a supplied model unchanged", (): void => {
    const own: IRecoveryPhotoLensModel = { ...resolveRecoveryPhotoLensModel("pinhole"), straight: false };
    assert.equal(resolveRecoveryPhotoLensModel(own), own);
  });
});
