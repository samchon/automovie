import assert from "node:assert/strict";
import { test } from "vitest";

import { unshearRecoveryCameraPixel } from "./unshearRecoveryCameraPixel";

test("unshearRecoveryCameraPixel preserves pixels when camera skew is zero", (): void => {
  const k: number[] = [1200, 0, 640, 0, 1180, 360, 0, 0, 1];
  assert.deepEqual(unshearRecoveryCameraPixel([712.5, 418.25], k), [712.5, 418.25]);
});

test("unshearRecoveryCameraPixel recovers the exact zero-skew pinhole pixel", (): void => {
  const fx: number = 1200;
  const fy: number = 1150;
  const skew: number = 18.5;
  const cx: number = 640;
  const cy: number = 360;
  const k: number[] = [fx, skew, cx, 0, fy, cy, 0, 0, 1];
  const x: number = 0.25;
  const y: number = -0.3;
  const skewedU: number = fx * x + skew * y + cx;
  const skewedV: number = fy * y + cy;
  const [uPrime, vPrime] = unshearRecoveryCameraPixel([skewedU, skewedV], k);
  assert.ok(Math.abs(uPrime - (fx * x + cx)) <= 1e-12);
  assert.equal(vPrime, skewedV);
});
