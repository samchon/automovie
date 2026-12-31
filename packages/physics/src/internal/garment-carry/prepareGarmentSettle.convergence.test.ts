import {
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshFollow,
} from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { GarmentPoint } from "../garment-wear/GarmentPoint";
import { clearGarmentStart } from "../garment-wear/clearGarmentStart";
import { fabric } from "../test/garmentPatch";
import { prepareCarriedSheet } from "./prepareCarriedSheet";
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

/** Separate level squares of 2 cm in two triangles each, 5 cm from one another along x. */
function makePieces(count: number): { rest: Float64Array; indices: number[]; flat: IAutoMovieVector2[] } {
  const places: number[] = [];
  const indices: number[] = [];
  for (let k: number = 0; k < count; ++k) {
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]])
      places.push(0.05 * k + 0.02 * x!, 0.02 * y!, 0);
    indices.push(...[0, 1, 2, 0, 2, 3].map((corner) => 4 * k + corner));
  }
  const rest = Float64Array.from(places);
  return { rest, indices, flat: indices.map((p) => ({ x: rest[3 * p]!, y: rest[3 * p + 1]! })) };
}

/** The first square a quarter wider, every other one carried 1 cm up without a change of shape. */
function poseFirst(rest: Float64Array): Float64Array {
  return rest.map((value, k) => {
    if (k < 12) return k % 3 === 0 ? 1.25 * value : value;
    return k % 3 === 2 ? value + 0.01 : value;
  });
}

describe("Garment settle early convergence and hierarchical start clearing", (): void => {
  test("Settle independent garment pieces separately and revisit only moved crossing faces", (): void => {
    const relaxed: number[][] = [];
    for (const count of [8, 16]) {
      const { rest, indices, flat } = makePieces(count);
      const posed = poseFirst(rest);
      const sides = Uint32Array.from(indices.flatMap((p, k) => [p, indices[k - k % 3 + (k + 1) % 3]!]));
      const apart = (places: Float64Array, row: number): number => {
        const [a, b] = [3 * sides[2 * row]!, 3 * sides[2 * row + 1]!];
        return Math.hypot(places[b]! - places[a]!, places[b + 1]! - places[a + 1]!, places[b + 2]! - places[a + 2]!);
      };
      const asked: number[] = [];
      const sheet = prepareCarriedSheet({ fabric, indices, flat, held: [], ties: [] }, rest, sides, {
        pairs: sides,
        deformed: (places, rows) => {
          asked.push(rows.length);
          return rows.some((row) => Math.abs(apart(places, row) - apart(rest, row)) > 1e-9);
        },
      });
      // A face is read for its limit only where its piece is opened for a solve.
      const opened: number[] = [];
      const limits = new Proxy(new Array<null>(indices.length / 3).fill(null), {
        get(target, key, receiver): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) opened.push(Number(key));
          return Reflect.get(target, key, receiver);
        },
      });
      const move = sheet.begin(posed.slice(), limits);
      const places = posed.slice();
      for (let turn: number = 0; turn < 10; ++turn) move(places, []);
      assert.deepEqual(opened, [0, 1]);
      // Every piece is asked once, and the still ones again in each later turn, over its own six sides alone.
      assert.equal(asked.length, count + 9 * (count - 1));
      assert.ok(asked.every((rows) => rows === 6));
      assert.ok(places[3]! - places[0]! < 0.025);
      assert.deepEqual(places.slice(12), posed.slice(12));

      // A wall under a point of the second square wakes it, although none of its lengths changed.
      const wall = {
        planes: Float64Array.from({ length: 16 * count }, (_, k) => (k % 4 === 2 ? 1 : 0)),
        on: new Uint8Array(4 * count),
        gaps: new Float64Array(4 * count),
      };
      wall.on[4] = 1;
      wall.gaps[4] = 0.02;
      move(places, [wall]);
      assert.deepEqual(opened, [0, 1, 2, 3]);
      assert.ok(places[14]! > posed[14]!);
      assert.deepEqual(places.slice(24), posed.slice(24));

      // With no surface below, the still squares keep their pose through a whole settling.
      const { errors, settle } = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [], under: [],
      });
      assert.deepEqual(errors, []);
      const settled = posed.slice();
      settle(settled);
      assert.deepEqual(settled.slice(12), posed.slice(12));
      assert.ok(settled[3]! - settled[0]! < 0.025);
      relaxed.push([...settled.slice(0, 12)]);
    }
    // How many pieces stand beside it does not change the answer of the deformed one.
    for (const [k, value] of relaxed[0]!.entries())
      assert.ok(Math.abs(value - relaxed[1]![k]!) < 1e-12, `${k}: ${value} beside 7, ${relaxed[1]![k]} beside 15`);

    // Each measurement of a settling retains the query, and a retained answer is the fresh one.
    const original = AutoMovieGeometryMeshCrossingQuery.prepareSelf;
    const retained: (boolean | undefined)[] = [];
    let prepared: number = 0;
    const spy = vi.spyOn(AutoMovieGeometryMeshCrossingQuery, "prepareSelf").mockImplementation((mesh, onPhysical) => {
      ++prepared;
      const meet = original(mesh, onPhysical);
      return (positions, options, stopAtFirst) => {
        retained.push(options?.retain);
        return meet(positions, options, stopAtFirst);
      };
    });
    try {
      const { rest, indices, flat } = makePieces(8);
      const { settle } = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [], under: [],
      });
      settle(poseFirst(rest));
      settle(rest.slice());
    } finally {
      spy.mockRestore();
    }
    assert.equal(prepared, 1);
    assert.deepEqual(retained, [true, true]);
    const crossed = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.25, 0.25, -0.5, 0.25, 0.25, 0.5, 0.75, 0.25, 0.5, 5, 5, 0, 6, 5, 0, 5, 6, 0];
    const lifted = crossed.map((value, k) => (k >= 9 && k < 18 && k % 3 === 2 ? value + 2 : value));
    const mesh = { positions: crossed, indices: [0, 1, 2, 3, 4, 5, 6, 7, 8], normals: null, uvs: null, skin: null };
    const meet = original(mesh);
    for (const pose of [crossed, lifted, crossed])
      assert.deepEqual(meet(pose, { retain: true }).crossings, original(mesh)(pose).crossings);
    assert.ok(original(mesh)(crossed).crossings.length > 0);
    assert.deepEqual(original(mesh)(lifted).crossings, []);
  });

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

  test("a stitch between two held points tells by how much the returned places miss its length", (): void => {
    const skin = makeGrid(8, 0.02, 0);
    const cloth = makeGrid(2, 0.02, 0.003);
    const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3), skin.positions);
    const { errors, settle } = prepareGarmentSettle({
      fabric,
      chart: cloth.positions,
      indices: cloth.indices,
      stretch: 1,
      flat: cloth.indices.map((row) => ({ x: cloth.positions[3 * row]!, y: cloth.positions[3 * row + 1]! })),
      // Every point is prescribed, so no sweep can close the stitch.
      held: Array.from({ length: cloth.positions.length / 3 }, (_, i) => i),
      ties: [[0, 2]],
      under: [{ touch, gap: 0.001, solid: true }],
    });
    assert.deepEqual(errors, []);
    const posed = cloth.positions.map((v, i) => (i % 3 === 0 ? 1.25 * v : v));
    const moved = posed.slice();
    const residual = settle(moved);
    assert.deepEqual(moved, posed);
    // The ends lie 4 cm apart on the chart and 5 cm apart in the pose.
    assert.ok(Math.abs(residual - 0.01) < 1e-12, String(residual));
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
