import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { prepareRecoveryPhotoCorrection } from "./prepareRecoveryPhotoCorrection";

describe("prepareRecoveryPhotoCorrection", (): void => {
  const matrix: readonly number[] = [1100, 3, 621, 0, 1000, 479, 0, 0, 1];
  const lens: IRecoveryPhotoLens = { matrix, distortion: [0.1, -0.02, 0.001, -0.002] };
  // The synthetic forward transform has no detector noise. Ask for
  // 10⁻⁸ px, well above binary64 spacing near a 1200 px coordinate.
  const tolerance: number = 1e-8;

  /** Independent vector form with P = (p2, p1). */
  function observe(x: number, y: number, k1: number): AutoMovieVector2Tuple {
    const r: number = x * x + y * y;
    const scale: number = 1 + r * (k1 - 0.02 * r) + 2 * (0.001 * y - 0.002 * x);
    const u: number = scale * x - 0.002 * r;
    const v: number = scale * y + 0.001 * r;
    return [1100 * u + 3 * v + 621, 1000 * v + 479];
  }

  test("corrects a skewed chart throughout the disk, including rays displaced outside it", (): void => {
    const mutable: number[] = [...matrix];
    const correct: ReturnType<typeof prepareRecoveryPhotoCorrection> =
      prepareRecoveryPhotoCorrection({ ...lens, matrix: mutable }, 0.5, tolerance, 30);
    assert.ok(correct);
    mutable[0] = 0;
    for (const x of [-0.499, -0.3, 0, 0.3, 0.499])
      for (const y of [-0.3, 0, 0.3]) {
        const r: number = x * x + y * y;
        if (r >= 0.25) continue;
        const got: AutoMovieVector2Tuple | null = correct(observe(x, y, 0.1));
        assert.ok(got);
        // Distortion perturbation norm < 0.1 here, with K condition
        // number below 1.2. Twice the forward tolerance bounds inversion.
        assert.ok(Math.hypot(got[0] - (1100 * x + 3 * y + 621), got[1] - (1000 * y + 479)) < 2 * tolerance);
      }
  });

  test("keeps oblique boundary projections inside the certified disk", (): void => {
    for (const k1 of [0.1, 0.7]) {
      const correct: ReturnType<typeof prepareRecoveryPhotoCorrection> =
        prepareRecoveryPhotoCorrection({ matrix, distortion: [k1, -0.02, 0.001, -0.002] }, 0.5, tolerance, 100);
      assert.ok(correct);
      for (let i: number = 0; i < 360; i++) {
        const x: number = 0.499 * Math.cos(Math.PI * i / 180);
        const y: number = 0.499 * Math.sin(Math.PI * i / 180);
        const pixel: AutoMovieVector2Tuple = observe(x, y, k1);
        const v: number = (pixel[1] - 479) / 1000;
        assert.ok(Math.hypot((pixel[0] - 621 - 3 * v) / 1100, v) > 0.5);
        const result: AutoMovieVector2Tuple | null = correct(pixel);
        assert.ok(result);
        // The largest perturbation norm bound here is 0.544.
        // With cond(K₂×₂) < 1.2 the inverse amplification is < 3.
        assert.ok(Math.hypot(result[0] - (1100 * x + 3 * y + 621), result[1] - (1000 * y + 479)) < 3 * tolerance);
      }
    }
  });

  test("refuses a projected exterior fixed point, insufficient work and an uncertified disk", (): void => {
    const inverse: ReturnType<typeof prepareRecoveryPhotoCorrection> =
      prepareRecoveryPhotoCorrection(lens, 0.5, tolerance, 30);
    assert.ok(inverse);
    assert.equal(inverse([1800, 479]), null);
    const one: ReturnType<typeof prepareRecoveryPhotoCorrection> =
      prepareRecoveryPhotoCorrection(lens, 0.5, tolerance, 1);
    assert.ok(one);
    assert.equal(one([800, 510]), null);
    assert.equal(prepareRecoveryPhotoCorrection(lens, 3, tolerance, 30), null);
    assert.equal(prepareRecoveryPhotoCorrection(lens, Number.MAX_VALUE, tolerance, 30), null);
    assert.equal(prepareRecoveryPhotoCorrection(lens, 0.5, tolerance, 0), null);
    assert.equal(prepareRecoveryPhotoCorrection(lens, 0.5, 0, 30), null);
  });

  test("admits both sides of a rounded boundary without expanding the disk", (): void => {
    for (const distortion of [null, lens.distortion]) {
      const inverse: ReturnType<typeof prepareRecoveryPhotoCorrection> =
        prepareRecoveryPhotoCorrection({ matrix, distortion }, 0.5, tolerance, 100);
      assert.ok(inverse);
      for (const radius of [0.5, 0.5 - 2 ** -54, 0.500001])
        for (let i: number = 0; i < 360; i++) {
          const x: number = radius * Math.cos(Math.PI * i / 180);
          const y: number = radius * Math.sin(Math.PI * i / 180);
          const px: number = 1100 * x + 3 * y + 621;
          const py: number = 1000 * y + 479;
          const point: AutoMovieVector2Tuple | null = inverse(distortion === null ? [px, py] : observe(x, y, 0.1));
          if (radius > 0.5) assert.equal(point, null);
          else {
            assert.ok(point);
            const v: number = (point[1] - 479) / 1000;
            assert.ok(Math.hypot((point[0] - 621 - 3 * v) / 1100, v) <= 0.5);
            assert.ok(Math.hypot(point[0] - px, point[1] - py) <= tolerance);
          }
        }
    }
  });

  test("bounds inverse error near a compressive radial edge", (): void => {
    const inverse: ReturnType<typeof prepareRecoveryPhotoCorrection> =
      prepareRecoveryPhotoCorrection({ matrix, distortion: [-1, 0, 0, 0] }, 0.5, tolerance, 150);
    assert.ok(inverse);
    const x: number = 0.49;
    const point: AutoMovieVector2Tuple | null = inverse([621 + 1100 * (x - x ** 3), 479]);
    assert.ok(point);
    assert.ok(Math.abs(point[0] - (621 + 1100 * x)) <= tolerance);
  });

  test("inverts a fisheye far from its axis within a few steps", (): void => {
    const distortion: readonly number[] = [0.02, -0.004, 0, 0];
    const correct: ReturnType<typeof prepareRecoveryPhotoCorrection> =
      prepareRecoveryPhotoCorrection({ matrix, model: "fisheye", distortion }, 4, tolerance, 20);
    assert.ok(correct);
    for (const degrees of [1, 30, 60, 75]) {
      const angle: number = degrees * Math.PI / 180;
      const distorted: number = angle * (1 + 0.02 * angle ** 2 - 0.004 * angle ** 4);
      const point: AutoMovieVector2Tuple | null = correct([621 + 1100 * 0.6 * distorted + 3 * 0.8 * distorted, 479 + 1000 * 0.8 * distorted]);
      assert.ok(point);
      const radius: number = Math.tan(angle);
      assert.ok(Math.hypot(point[0] - (621 + 1100 * 0.6 * radius + 3 * 0.8 * radius), point[1] - (479 + 1000 * 0.8 * radius)) <= tolerance);
    }
    // A model takes the number of its own coefficients.
    assert.equal(prepareRecoveryPhotoCorrection({ matrix, model: "fisheye", distortion: [0.02] }, 4, tolerance, 20), null);
  });

  test("retains pinhole pixels exactly inside the admitted disk", (): void => {
    const correct: ReturnType<typeof prepareRecoveryPhotoCorrection> =
      prepareRecoveryPhotoCorrection({ matrix, distortion: null }, 0.5, tolerance, 1);
    assert.ok(correct);
    assert.deepEqual(correct([1171, 479]), [1171, 479]);
    assert.equal(correct([1172, 479]), null);
  });
});
