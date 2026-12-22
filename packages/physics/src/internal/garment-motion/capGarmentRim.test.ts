import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { capGarmentRim } from "./capGarmentRim";

const CORNERS: number = 24;

/**
 * A tube of radius 0.2 and height 0.6 slit down its front, as its one rim: along the lower
 * hem, up one side of the slit, back along the upper hem and down the other side.
 */
function slit(gap: number): { cycle: number[]; positions: Float64Array } {
  const rows: number[] = [];
  const point = (i: number, y: number): void => {
    const angle: number = gap / 2 + (2 * Math.PI - gap) * i / CORNERS;
    rows.push(0.2 * Math.sin(angle), y, 0.2 * Math.cos(angle));
  };
  for (let i: number = 0; i <= CORNERS; ++i) point(i, 0);
  for (let j: number = 1; j < 6; ++j) point(CORNERS, 0.1 * j);
  for (let i: number = CORNERS; i >= 0; --i) point(i, 0.6);
  for (let j: number = 5; j > 0; --j) point(0, 0.1 * j);
  return { cycle: Array.from({ length: rows.length / 3 }, (_, i) => i), positions: Float64Array.from(rows) };
}

/** Total area of a cap, and the part of it that faces the slit. */
function measure(gap: number): { total: number; front: number; count: number } {
  const { cycle, positions } = slit(gap);
  const cap: number[] = capGarmentRim(cycle, positions);
  let total: number = 0;
  let front: number = 0;
  for (let i: number = 0; i < cap.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => positions.subarray(3 * cap[i + k]!, 3 * cap[i + k]! + 3)) as
      [Float64Array, Float64Array, Float64Array];
    const u: number[] = [0, 1, 2].map((k) => b[k]! - a[k]!);
    const v: number[] = [0, 1, 2].map((k) => c[k]! - a[k]!);
    const n: number[] = [0, 1, 2].map((k) => (u[(k + 1) % 3]! * v[(k + 2) % 3]! - u[(k + 2) % 3]! * v[(k + 1) % 3]!) / 2);
    total += Math.hypot(...n);
    front += Math.abs(n[2]!);
  }
  return { total, front, count: cap.length / 3 };
}

describe("capGarmentRim", () => {
  it("lies across the hems and across the slit", () => {
    const gap: number = 0.4;
    const { total, front, count } = measure(gap);
    assert.equal(count, 2 * CORNERS + 10);
    const slot: number = 0.6 * 0.4 * Math.sin(gap / 2);
    assert.ok(nclose(front, slot, 1e-9), `${front} vs ${slot}`);
    const step: number = (2 * Math.PI - gap) / CORNERS;
    const disc: number = 0.02 * (CORNERS * Math.sin(step) + Math.sin(gap));
    assert.ok(nclose(total, slot + 2 * disc, 1e-9), `${total} vs ${slot + 2 * disc}`);
  });

  it("loses the part across the slit as the slit closes", () => {
    assert.ok(measure(1e-6).front < 1e-6);
  });
});
