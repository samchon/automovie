import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseClose } from "./ILooseClose";
import { limitMoves } from "./limitMoves";

test("Stop mesh limiting when a pass changes no position", () => {
  const visits: number[] = [];
  for (const count of [8, 16]) {
    const points = [0, 1];
    let reads = 0;
    const pair: ILooseClose = {
      get points() { ++reads; return points; },
      shares: [1, -1], own: 1, up: [0, 1, 0], gap: 20, need: 1, still: null, cross: null as never,
    };
    const close = Array<ILooseClose>(count).fill(pair);
    const before = Float64Array.of(0, 20, 0, 0, 0, 0);
    for (const [first, second, led, endA, endB, closes, cut] of [
      [20, 0, 0, 20, 0, 0, 0],
      [22, 2, 0, 22, 2, 0, 0],
      [1, 0, 0, 2, -1, 17 / 20, 1],
      [1, 0, 1, 1, -2, 17 / 20, 2],
      [-2, 0, 2, -2, 0, 22 / 20, 0],
    ] as const) {
      reads = 0;
      const places = Float64Array.of(1, first, 0, 2, second, 0);
      const lightness = Float64Array.of(led ? 0 : 1, led === 2 ? 0 : 1);
      assert.deepEqual(limitMoves({ places, before, lightness }, close), { closes, cut });
      assert.deepEqual(places, Float64Array.of(1, endA, 0, 2, endB, 0));
      visits.push(reads);
    }
  }
  assert.deepEqual(visits, [8, 8, 16, 16, 8, 16, 16, 32, 32, 16]);
});

describe("limitMoves momentum, angular momentum, and passive non-pumping invariants", (): void => {
  test("conserves total linear momentum P, angular momentum L, and does not pump kinetic energy under common translation", (): void => {
    // 1 free point (0) at (0, 1, 0) vs 3 free triangle vertices (1, 2, 3) on y = 0 with centroid at (0, 0, 0).
    // Equal mass m = 2 (lightness = 0.5), gap = 1, up = (0, 1, 0), shares = [1, -1/3, -1/3, -1/3], still = null.
    const m: number = 2;
    const invM: number = 1 / m;
    const before: Float64Array = Float64Array.of(
      0, 1, 0,
      1, 0, 0,
      -0.5, 0, Math.sqrt(3) / 2,
      -0.5, 0, -Math.sqrt(3) / 2,
    );
    const lightness: Float64Array = Float64Array.of(invM, invM, invM, invM);
    const close: readonly ILooseClose[] = [{
      points: [0, 1, 2, 3],
      shares: [1, -1 / 3, -1 / 3, -1 / 3],
      own: 1,
      up: [0, 1, 0],
      gap: 1,
      need: 0.05,
      still: null,
      cross: null as never,
    }];

    for (const commonShiftY of [0, -1, 2.5]) {
      // Displacements along up: (-0.9, 0, 0, 0) plus commonShiftY on all 4 vertices.
      const places: Float64Array = before.slice();
      places[1]! += -0.9 + commonShiftY;
      places[4]! += commonShiftY;
      places[7]! += commonShiftY;
      places[10]! += commonShiftY;

      const measureInvariants = (pos: Float64Array) => {
        let px: number = 0, py: number = 0, pz: number = 0;
        let lx: number = 0, ly: number = 0, lz: number = 0;
        let ke2: number = 0;
        for (let k: number = 0; k < 4; ++k) {
          const i: number = 3 * k;
          const vx: number = pos[i]! - before[i]!;
          const vy: number = pos[i + 1]! - before[i + 1]!;
          const vz: number = pos[i + 2]! - before[i + 2]!;
          px += m * vx;
          py += m * vy;
          pz += m * vz;
          lx += m * (pos[i + 1]! * vz - pos[i + 2]! * vy);
          ly += m * (pos[i + 2]! * vx - pos[i]! * vz);
          lz += m * (pos[i]! * vy - pos[i + 1]! * vx);
          ke2 += m * (vx * vx + vy * vy + vz * vz);
        }
        return { px, py, pz, lx, ly, lz, ke2 };
      };

      const pre = measureInvariants(places);
      const { closes, cut } = limitMoves({ places, before, lightness }, close);
      const post = measureInvariants(places);

      assert.ok(cut > 0, `expected projection on commonShiftY=${commonShiftY}`);
      assert.ok(closes <= 1, `closes=${closes} must stay <= 1`);
      assert.ok(Math.abs(post.px - pre.px) < 1e-12);
      assert.ok(Math.abs(post.py - pre.py) < 1e-12, `Py drift: ${post.py} vs ${pre.py}`);
      assert.ok(Math.abs(post.pz - pre.pz) < 1e-12);
      assert.ok(Math.abs(post.lx - pre.lx) < 1e-12, `Lx drift: ${post.lx} vs ${pre.lx}`);
      assert.ok(Math.abs(post.ly - pre.ly) < 1e-12, `Ly drift: ${post.ly} vs ${pre.ly}`);
      assert.ok(Math.abs(post.lz - pre.lz) < 1e-12, `Lz drift: ${post.lz} vs ${pre.lz}`);
      assert.ok(post.ke2 <= pre.ke2 + 1e-12, `kinetic energy pumped on commonShiftY=${commonShiftY}: ${post.ke2} > ${pre.ke2}`);
    }
  });

  test("clamps a tilting triangle corner that crosses the separating plane even when the barycentric point stays below the limit", (): void => {
    // Point 0 at (0, 0.002, 0) against free triangle (1, 2, 3) on y = 0, closest near vertex 1 (w = [0.9, 0.05, 0.05]).
    // Vertex 3 swings upward by +0.003 (> gap = 0.002) while vertex 1 stays put: barycentric closing is only 0.00015 <= 0.85 * gap,
    // yet corner 3 would tunnel past point 0 unless the per-vertex midplane clamp runs as fallback.
    const before: Float64Array = Float64Array.of(
      0, 0.002, 0,
      0, 0, 0,
      0.02, 0, 0,
      0, 0, 0.02,
    );
    const places: Float64Array = before.slice();
    places[10] = 0.003;
    const lightness: Float64Array = Float64Array.of(1, 1, 1, 1);
    const close: readonly ILooseClose[] = [{
      points: [0, 1, 2, 3],
      shares: [1, -0.9, -0.05, -0.05],
      own: 1,
      up: [0, 1, 0],
      gap: 0.002,
      need: 0.001,
      still: null,
      cross: null as never,
    }];
    const { closes, cut } = limitMoves({ places, before, lightness }, close);
    assert.ok(cut > 0, "expected corner clamp to cut tunneling vertex displacement");
    assert.ok(closes <= 0.85 + 1e-12, `expected closes <= 0.85, got ${closes}`);
  });
});
