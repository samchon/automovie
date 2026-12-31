import { AutoMovieGeometryMeshFollow } from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { GarmentPoint } from "../garment-wear/GarmentPoint";
import { clearGarmentStart } from "../garment-wear/clearGarmentStart";
import { fabric } from "../test/garmentPatch";
import { prepareGarmentSettle } from "./prepareGarmentSettle";
import { prepareGarmentTouch } from "./prepareGarmentTouch";

function makeGrid(side: number, step: number, z: number): { positions: Float64Array; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= side; ++j)
    for (let i: number = 0; i <= side; ++i)
      positions.push(step * (i - side / 2), step * (j - side / 2), z);
  for (let j: number = 0; j < side; ++j)
    for (let i: number = 0; i < side; ++i) {
      const a: number = j * (side + 1) + i;
      indices.push(a, a + 1, a + side + 2, a, a + side + 2, a + side + 1);
    }
  return { positions: Float64Array.from(positions), indices };
}

describe("Garment settle early convergence and hierarchical start clearing", (): void => {
  test("a stretched pose keeps just the carried positions and two histories across sheet steps", (): void => {
    const cloth = makeGrid(4, 0.05, 0);
    const skin = makeGrid(8, 0.05, -0.003);
    const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3), skin.positions);
    const { settle } = prepareGarmentSettle({
      fabric,
      chart: cloth.positions, indices: cloth.indices, stretch: 0.05,
      flat: cloth.indices.map((row) => ({ x: cloth.positions[3 * row]!, y: cloth.positions[3 * row + 1]! })),
      held: [], ties: [], under: [{ touch, gap: 0.001, solid: true }],
    });
    let copies: number = 0;
    class Places extends Float64Array {
      public override slice(start?: number, end?: number) {
        ++copies;
        return super.slice(start, end);
      }
    }
    const start = cloth.positions.map((v, i) => i % 3 === 0 ? 1.5 * v : v);
    const moved = new Places(start);
    settle(moved);
    assert.ok(moved[12]! - moved[0]! < start[12]! - start[0]!);
    assert.equal(copies, 3);
  });

  test("a projected cloth does not accelerate away from its plane after reaching rest", (): void => {
    const failures: number[][] = [];
    const body = makeGrid(6, 1 / 16, 0);
    const cloth = makeGrid(2, 1 / 64, 1 / 64);
    const lift: number = 1 / 128;
    const support = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(body.indices, body.positions.length / 3), body.positions);
    const reads: number[] = [];
    const { settle } = prepareGarmentSettle({
      fabric,
      chart: cloth.positions,
      indices: cloth.indices,
      flat: cloth.indices.map((row) => ({ x: cloth.positions[3 * row]!, y: cloth.positions[3 * row + 1]! })),
      stretch: 0.5,
      held: [],
      ties: [],
      under: [{
        touch: {
          ...support,
          near(face, x, y, z, out): number {
            if (x === 0 && y === 0) reads.push(z);
            return support.near(face, x, y, z, out);
          },
        },
        gap: lift,
        solid: true,
      }],
    });
    // Translation normal to the plane preserves every length and angle.
    // With no holds or other obstacles the only projection ends at the same
    // plane, from either a shallow or a deep start.
    for (const start of [0, 1 / 256, lift, 1 / 128 + 0.001, 0]) {
      const pose = cloth.positions.map((v, i) => i % 3 === 2 ? start : v);
      reads.length = 0;
      settle(pose);
      assert.ok(reads.length > 0);
      assert.equal(reads[0], start);
      for (let i: number = 0; i < pose.length; ++i)
        if (i % 3 !== 2) assert.ok(Math.abs(pose[i]! - cloth.positions[i]!) < 1e-12);
      const height = pose[14]!;
      if (Math.abs(height - lift - 0.001) > 1e-12)
        failures.push([start, height, ...reads]);
    }
    assert.deepEqual(failures, []);
  });

  test("a coarser rest tolerance saves contact passes on the same stretched positions", () => {
    for (const side of [2, 4]) {
      const skin = makeGrid(8, 0.04, 0);
      const cloth = makeGrid(side, 0.02, 0.003);
      const support = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3), skin.positions);
      function work(tolerance: number): number {
        let reads = 0;
        const props = {
          tolerance, fabric, chart: cloth.positions,
          indices: cloth.indices, stretch: 0.5, held: [], ties: [],
          flat: cloth.indices.map((i) => ({ x: cloth.positions[3 * i]!, y: cloth.positions[3 * i + 1]! })),
          under: [{ gap: 0.001, solid: true, touch: {
            ...support,
            near(...args: Parameters<typeof support.near>): number {
              ++reads;
              return support.near(...args);
            },
          } }],
        };
        const { settle } = prepareGarmentSettle(props);
        reads = 0;
        settle(cloth.positions.map((v, i) => i % 3 === 0 ? 1.5 * v : v));
        return reads;
      }
      const coarse = work(0.02);
      const fine = work(1e-6);
      assert.ok(coarse > 0 && coarse < fine, JSON.stringify({ coarse, fine }));
    }
  });

  test("prepareGarmentSettle exits early on an already-converged neutral cloth", (): void => {
    const skin = makeGrid(20, 0.02, 0);
    const cloth = makeGrid(4, 0.02, 0.003);
    const rawTouch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3), skin.positions);
    let nearCalls: number = 0;
    const countedTouch = {
      ...rawTouch,
      near: (face: number, x: number, y: number, z: number, out: Float64Array): number => {
        ++nearCalls;
        return rawTouch.near(face, x, y, z, out);
      },
    };
    const flat: IAutoMovieVector2[] = cloth.indices.map((row) => ({
      x: cloth.positions[3 * row]!,
      y: cloth.positions[3 * row + 1]!,
    }));
    const { settle } = prepareGarmentSettle({
      fabric,
      chart: cloth.positions,
      indices: cloth.indices,
      flat,
      stretch: 0.5,
      held: [],
      ties: [],
      under: [{ touch: countedTouch, gap: 0.001, solid: true }],
    });
    nearCalls = 0;
    const positions = cloth.positions.slice();
    settle(positions);
    // Without early exit, 240/6 = 40 main looks + 8 finish looks = 48 passes (> 1500 near calls).
    // With early convergence exit, only 1 main look + 1 finish look run (< 250 near calls).
    assert.ok(nearCalls < 300, `expected early convergence exit (< 300 near calls), got ${nearCalls}`);
    for (let i: number = 0; i < positions.length; ++i)
      assert.ok(Math.abs(positions[i]! - cloth.positions[i]!) < 1e-12);
  });

  test("clearGarmentStart prunes clear sub-triangles hierarchically while lifting localized penetration", (): void => {
    // Large triangle of side 1.0 m above a small sphere of radius 0.05 m centered at (0.05, 0.05, -0.045).
    const points: (GarmentPoint | null)[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
    const faces: number[] = [0, 1, 2];
    let queries: number = 0;
    const surface = ([x, y, z]: GarmentPoint) => {
      ++queries;
      const dx = x - 0.05;
      const dy = y - 0.05;
      const dz = z + 0.045;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const gap = len - 0.05;
      const nx = dx / len;
      const ny = dy / len;
      const nz = dz / len;
      return {
        gap,
        at: [0.05 + 0.05 * nx, 0.05 + 0.05 * ny, -0.045 + 0.05 * nz] as GarmentPoint,
        normal: [nx, ny, nz] as GarmentPoint,
        out: [nx, ny, nz] as GarmentPoint,
      };
    };
    clearGarmentStart(points, faces, [surface], 0.002);
    // Uniform grid for 1 m triangle at gap 0.002 would be split=125 -> ~8000 queries per round!
    // Hierarchical sphere pruning keeps queries well below 500 while clearing the bump.
    assert.ok(queries < 500, `expected hierarchical pruning (< 500 queries), got ${queries}`);
    assert.ok(points[0]![2] > 0.003, `expected corner near bump to lift, got z=${points[0]![2]}`);
  });

  test("skips square roots on satisfied edges and unstretched faces during prepareGarmentSettle", (): void => {
    const cloth = makeGrid(8, 0.02, 0.003);
    const skin = makeGrid(16, 0.02, 0);
    const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3), skin.positions);
    const { settle } = prepareGarmentSettle({
      fabric,
      chart: cloth.positions,
      indices: cloth.indices,
      stretch: 0.5,
      flat: cloth.indices.map((row) => ({ x: cloth.positions[3 * row]!, y: cloth.positions[3 * row + 1]! })),
      held: [],
      ties: [],
      under: [{ touch, gap: 0.001, solid: true }],
    });
    // Slightly stretch X by 10% so faces remain well under the 50% strain limit while edges relax.
    const posed = cloth.positions.map((v, i) => (i % 3 === 0 ? 1.1 * v : v));
    const origSqrt = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = ((x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    }) as typeof Math.sqrt;
    try {
      settle(posed);
    } finally {
      Math.sqrt = origSqrt;
    }
    // Unrepaired code runs 3 sqrts/face in limitGarmentFace + 1 sqrt/edge in draw/gather even when satisfied (302,556 sqrts).
    assert.ok(sqrtCalls <= 150000, `expected <= 150000 Math.sqrt calls on 8x8 settle, got ${sqrtCalls}`);
    // Stretched X edges still relax back within 1% of rest width.
    const restWidth: number = cloth.positions[3 * 8]! - cloth.positions[0]!;
    const settledWidth: number = posed[3 * 8]! - posed[0]!;
    assert.ok(settledWidth <= restWidth * 1.01, `expected width <= ${restWidth * 1.01}, got ${settledWidth}`);
  });
});
