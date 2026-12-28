import assert from "node:assert/strict";
import { test } from "vitest";

import { boundGapRounding } from "./boundGapRounding";

const UNIT: readonly number[] = [-1, -1, -1, 1, 1, 1];
const REST: readonly number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

/** A number in whole steps of 2⁻¹²⁰. It has no digit below them where it is above 2⁻⁶⁷. */
function whole(value: number): bigint {
  return BigInt(value * Number(1n << 120n));
}

/** What two factors off by half a unit of rounding, away from 0, multiply to, in steps of 2⁻³⁴⁶. */
function spread(one: number, other: number): bigint {
  const wide = (value: number): bigint => whole(value) * ((1n << 53n) + 1n);
  return wide(one) * wide(other);
}

test("the bound covers the error of placed points against whole numbers, and is not far above it", (): void => {
  const [c, s]: [number, number] = [Math.cos(1.1), Math.sin(1.1)];
  const frame: number[] = [0.6 * c, 0.6 * s, -0.8, -s, c, 0, 0.8 * c, 0.8 * s, 0.6, -0.9, 1.3, 0.2];
  const bound: number = boundGapRounding(UNIT, frame);
  let most: number = 0;
  for (let i: number = 1; i <= 1_000; ++i) {
    const point: number[] = [Math.sin(i), Math.sin(2.3 * i), Math.sin(3.7 * i)];
    const errors: number[] = [0, 1, 2].map((axis: number): number => {
      const placed: number =
        frame[axis]! * point[0]! + frame[3 + axis]! * point[1]! + frame[6 + axis]! * point[2]! + frame[9 + axis]!;
      const exact: bigint =
        spread(frame[axis]!, point[0]!) + spread(frame[3 + axis]!, point[1]!) + spread(frame[6 + axis]!, point[2]!) +
        spread(frame[9 + axis]!, 1);
      const error: bigint = (whole(placed) << 226n) - exact;
      return Number(error >> 226n) / Number(1n << 120n);
    });
    most = Math.max(most, Math.hypot(...errors));
  }
  assert.ok(most <= bound, `${most} is above ${bound}`);
  assert.ok(most > bound / 20, `${most} is far below ${bound}`);
});

test("the bound grows with the scene and keeps a translation that cancels", (): void => {
  const near: number = boundGapRounding(UNIT, REST);
  const small: number[] = REST.map((value: number): number => 0.01 * value);
  assert.ok(Math.abs(boundGapRounding(UNIT, small) / near - 0.01) < 1e-12);
  const far: number[] = [999, -1, -1, 1001, 1, 1];
  const back: number[] = [...REST.slice(0, 9), -1000, 0, 0];
  assert.ok(boundGapRounding(far, back) > 1000 * near);
});
