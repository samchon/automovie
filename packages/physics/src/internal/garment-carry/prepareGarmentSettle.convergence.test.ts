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
import { measureGarmentStretch } from "./measureGarmentStretch";
import { prepareCarriedSheet } from "./prepareCarriedSheet";
import { prepareGarmentFaceLimit } from "./prepareGarmentFaceLimit";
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

  test.each([false, true])("particle planes replay a moving support and undo against a fresh settle held=%s", (held) => {
    const skin = makeGrid(6, 1 / 16, 0);
    const cloth = makeGrid(2, 1 / 64, 1 / 64);
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3);
    const gap = 1 / 128;
    function bind() {
      const support = prepareGarmentTouch(sheet, skin.positions);
      const { settle } = prepareGarmentSettle({
        fabric, chart: cloth.positions, indices: cloth.indices, stretch: 0.05,
        flat: cloth.indices.map((p) => ({ x: cloth.positions[3 * p]!, y: cloth.positions[3 * p + 1]! })),
        held: held ? [0, 2] : [], ties: [], under: [{ touch: support, gap, solid: true }],
      });
      const wall = skin.positions.slice();
      return (height: number, stretch: number) => {
        for (let k = 2; k < wall.length; k += 3) wall[k] = height;
        support.pose(wall);
        const positions = cloth.positions.map((v, k) => k === 12 ? v + stretch : v);
        const residual = settle(positions);
        // Every particle lies over the interior of this horizontal plane.
        // Read the returned coordinates, including both held corners.
        let penetration = 0;
        for (let k = 2; k < positions.length; k += 3)
          penetration = Math.max(penetration, gap + fabric.thickness + height - positions[k]!);
        assert.ok(Number.isFinite(residual) && residual >= penetration, JSON.stringify({ height, stretch, residual, penetration }));
        return { positions, residual };
      };
    }
    const run = bind();
    const first = run(0, 0);
    for (const [height, stretch] of [[1 / 64, 0], [1 / 64, 1 / 256], [1 / 64, 0], [0, 1 / 256], [0, 0]] as const) {
      const result = run(height, stretch);
      assert.deepEqual(result, bind()(height, stretch));
      if (height > 0) assert.ok(result.positions[2]! > first.positions[2]!);
      if (height === 0 && stretch === 0) assert.deepEqual(result, first);
    }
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

  test("a moving diagonal refreshes its faces while a stationary edge keeps its plane until the final check", (): void => {
    const { rest, indices, flat } = makePieces(2);
    const skin = makeGrid(18, 0.01, -0.003);
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3);
    const peak = 3 * (10 * 19 + 10) + 2;
    const raised = skin.positions.slice();
    raised[peak] = -0.001;
    const edge = (rest[12]! + rest[15]!) / 2;
    const bind = (layered: boolean) => {
      const skinTouch = prepareGarmentTouch(sheet, skin.positions);
      let reads = 0;
      const solver = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [],
        under: [{ gap: 0.001, solid: true, touch: {
          ...skinTouch,
          near(face, x, y, z, out): number {
            if (x === edge && y === 0) ++reads;
            return skinTouch.near(face, x, y, z, out);
          },
        } }],
      });
      // An unreachable lower layer forces full reads without applying a projection.
      if (layered) solver.addLayer(prepareGarmentTouch(sheet, makeGrid(18, 0.01, -1).positions), 0.001);
      return (pose: Float64Array) => {
        skinTouch.pose(pose);
        const positions = rest.slice();
        reads = 0;
        const residual = solver.settle(positions);
        return { positions, residual, reads };
      };
    };
    const single = bind(false);
    const full = bind(true);
    for (const pose of [raised, skin.positions, raised]) {
      const result = single(pose);
      const reference = full(pose);
      assert.deepEqual(result.positions, reference.positions);
      assert.equal(result.residual, reference.residual);
      assert.equal(result.reads, 2);
      if (pose === raised) {
        assert.ok(result.positions[2]! > 0);
        assert.ok(reference.reads > result.reads);
      } else assert.deepEqual(result.positions, rest);
    }
  });

  test("fixed finish winners reproduce every walked place and leave the final residual independent", () => {
    const { rest, indices, flat } = makePieces(2);
    const skin = makeGrid(18, 0.01, -0.003);
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3);
    const peak = 3 * (10 * 19 + 10) + 2;
    // One diagonal must clear the peak. The other piece deforms far above
    // the surface so its samples stay fixed outside the LOCAL shortcut.
    const posed = rest.slice();
    for (let p = 4; p < 8; ++p) posed[3 * p + 2] = 0.01;
    posed[15]! += 0.001;
    const bind = (active: boolean) => {
      const raw = prepareGarmentTouch(sheet, skin.positions);
      const readings: number[][] = [];
      const replayed: boolean[] = [];
      const bearer: ReturnType<typeof prepareGarmentTouch> = {
        ...raw,
        near(seed, x, y, z, place) {
          const distance = raw.near(seed, x, y, z, place);
          readings.push([x, y, z, distance, ...place]);
          replayed.push(false);
          return distance;
        },
        remeasure(face, x, y, z, weights, place) {
          const distance = raw.remeasure(face, x, y, z, weights, place);
          readings.push([x, y, z, distance, ...place]);
          replayed.push(true);
          return distance;
        },
      };
      const { settle } = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, bearer,
        held: Array.from({ length: 8 }, (_, i) => i), ties: [],
        under: [{ gap: 0.001, solid: true, touch: bearer }],
      });
      return (support: ArrayLike<number>) => {
        raw.pose(support);
        readings.length = 0;
        replayed.length = 0;
        const positions = posed.slice();
        const residual = settle(positions, undefined, active ? bearer : undefined);
        // Each square contributes four particles, five edges and two faces.
        assert.ok(readings.length >= 22);
        assert.ok(replayed.slice(-22).every((hit) => !hit));
        return { positions, residual, readings: readings.slice(), hits: replayed.filter(Boolean).length };
      };
    };
    const active = bind(true);
    const ordinary = bind(false);
    const support = skin.positions.slice();
    for (const height of [-0.001, -0.003, -0.001]) {
      support[peak] = height;
      const { hits, ...answer } = active(support);
      const { hits: baseline, ...reference } = ordinary(support);
      assert.equal(baseline, 0);
      assert.deepEqual(answer, reference);
      if (height === -0.001) {
        assert.ok(answer.positions[2]! > 0);
        assert.ok(hits >= 11, String(hits));
      }
    }
    const shared = new Float64Array(new SharedArrayBuffer(support.byteLength));
    shared.set(support);
    Object.defineProperty(shared, "buffer", { value: support.buffer });
    for (const external of [shared, Array.from(support), Float32Array.from(support)]) {
      const answer = active(external);
      assert.equal(answer.hits, 0);
      assert.deepEqual(answer, ordinary(external));
    }
  });

  test("crossing repairs start a new winner history and leave a remote part alone", () => {
    const { rest, indices, flat } = makePieces(3);
    const skin = makeGrid(4, 0.125, -0.03);
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3);
    const crossed = rest.slice();
    // Rotate the second square through the first without stretching its edges.
    for (let p = 4; p < 8; ++p) {
      crossed[3 * p] = 0.008;
      crossed[3 * p + 1]! += 0.003;
      crossed[3 * p + 2] = rest[3 * p]! - 0.06;
    }
    const bind = (active: boolean) => {
      const raw = prepareGarmentTouch(sheet, skin.positions);
      let checks = 0;
      const bearer: ReturnType<typeof prepareGarmentTouch> = {
        ...raw,
        fixed() {
          ++checks;
          return raw.fixed();
        },
      };
      const { settle } = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [], bearer,
        under: [{ gap: 0.001, solid: true, touch: bearer }],
      });
      return (pose: Float64Array) => {
        const positions = pose.slice();
        const pairs: number[] = [];
        checks = 0;
        const residual = settle(positions, (a, b) => pairs.push(a, b), active ? bearer : undefined);
        assert.deepEqual(positions.slice(24), rest.slice(24));
        if (active && pose === crossed) assert.ok(checks > 0);
        else assert.equal(checks, 0);
        return { positions, pairs, residual };
      };
    };
    const active = bind(true);
    const ordinary = bind(false);
    for (const pose of [crossed, rest, crossed])
      assert.deepEqual(active(pose), ordinary(pose));
  });

  test("remeasuring a tied winner preserves its offset and leaves rim scratch untouched", () => {
    const skin = makeGrid(1, 2, 0);
    const sheet = AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, 4);
    const weights = new Float64Array(3);
    for (const extra of [0, 1 / 64]) {
      const touch = prepareGarmentTouch(sheet, skin.positions, {
        base: 1 / 64, faces: Float64Array.of(1 / 64, 1 / 64 + 2 * extra),
      });
      const walked = Float64Array.of(1, -0, 3, 4, 5, 6, 7, 8);
      const measured = walked.slice();
      const winner = extra === 0 ? 0 : 1;
      assert.equal(touch.near(1 - winner, 0, 0, -0.125, walked), -0.125);
      assert.equal(walked[7], winner);
      assert.equal(walked[6], extra);
      assert.equal(touch.remeasure(winner, 0, 0, -0.125, weights, measured), -0.125);
      assert.deepEqual(measured, walked);
      const prior = measured.slice();
      assert.equal(touch.near(1, 1, 0, 0.125, walked), Infinity);
      assert.equal(touch.remeasure(0, 1, 0, 0.125, weights, measured), Infinity);
      assert.deepEqual(walked, prior);
      assert.deepEqual(measured, prior);
    }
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

/** A level skin patch of eight centimetres at height z, covering the first two centimetre piece with margin. */
function supportSkin(z: number): { positions: Float64Array; indices: number[] } {
  return makeGrid(4, 0.02, z);
}

/** The first piece stretched a quarter along x and pressed down by 0.8 mm, every other piece at rest. */
function poseFirstPressed(rest: Float64Array): Float64Array {
  return rest.map((value, k) => {
    if (k >= 12) return value;
    if (k % 3 === 0) return 1.25 * value;
    if (k % 3 === 2) return value - 0.0008;
    return value;
  });
}

function edgeSides(indices: readonly number[]): Uint32Array {
  return Uint32Array.from(indices.flatMap((p, k) => [p, indices[k - k % 3 + (k + 1) % 3]!]));
}

function openedFaces(limitCount: number): { opened: number[]; limits: (null)[] } {
  const opened: number[] = [];
  const limits: (null)[] = new Proxy(new Array<null>(limitCount).fill(null), {
    get(target, key, receiver): unknown {
      if (typeof key === "string" && /^\d+$/.test(key)) opened.push(Number(key));
      return Reflect.get(target, key, receiver);
    },
  });
  return { opened, limits };
}

describe("Garment settle full relaxation and invalidation controls", (): void => {
  test("compares one deformed piece among 8 and 16 with eager and independent component relaxation", (): void => {
    for (const count of [8, 16]) {
      const { rest, indices, flat } = makePieces(count);
      const posed = poseFirstPressed(rest);
      const sides: Uint32Array = edgeSides(indices);
      const apart = (places: Float64Array, row: number): number => {
        const [a, b] = [3 * sides[2 * row]!, 3 * sides[2 * row + 1]!];
        return Math.hypot(places[b]! - places[a]!, places[b + 1]! - places[a + 1]!, places[b + 2]! - places[a + 2]!);
      };
      // Lazy transport: only the deformed piece opens.
      const sparseSheet = prepareCarriedSheet({ fabric, indices, flat, held: [], ties: [] }, rest, sides, {
        pairs: sides,
        deformed: (places, rows) => rows.some((row) => Math.abs(apart(places, row) - apart(rest, row)) > 1e-9),
      });
      const sparseOpened = openedFaces(indices.length / 3);
      const move = sparseSheet.begin(posed.slice(), sparseOpened.limits);
      const sparse = posed.slice();
      for (let turn: number = 0; turn < 10; ++turn) move(sparse, []);
      assert.deepEqual(sparseOpened.opened, [0, 1]);
      assert.ok(sparse[3]! - sparse[0]! < 0.025, `SPARSE WIDTH ${sparse[3]! - sparse[0]!}`);

      // Eager control: the same input with transport omitted opens and solves every piece.
      const eagerOpened = openedFaces(indices.length / 3);
      const eagerSheet = prepareCarriedSheet({ fabric, indices, flat, held: [], ties: [] }, rest, sides);
      const eagerMove = eagerSheet.begin(posed.slice(), eagerOpened.limits);
      const eager = posed.slice();
      for (let turn: number = 0; turn < 10; ++turn) eagerMove(eager, []);
      assert.equal(new Set(eagerOpened.opened).size, count * 2, `eager opens every face at ${count}`);
      assert.ok(eagerOpened.opened.length > sparseOpened.opened.length);
      for (let k: number = 0; k < 12; ++k)
        assert.ok(Math.abs(sparse[k]! - eager[k]!) <= 1e-12, `${count}: eager piece ${k}: ${sparse[k]} vs ${eager[k]}`);

      // Independent component solve of the deformed piece alone, with no reduced-piece resting reuse.
      const pieceIndices: number[] = [0, 1, 2, 0, 2, 3];
      const aloneOpened = openedFaces(2);
      const aloneSheet = prepareCarriedSheet(
        { fabric, indices: pieceIndices, flat: flat.slice(0, 6), held: [], ties: [] },
        rest.slice(0, 12),
        sides.subarray(0, 12),
      );
      const aloneMove = aloneSheet.begin(posed.slice(0, 12), aloneOpened.limits);
      const alone = posed.slice(0, 12);
      for (let turn: number = 0; turn < 10; ++turn) aloneMove(alone, []);
      assert.deepEqual(aloneOpened.opened, [0, 1]);
      for (let k: number = 0; k < 12; ++k)
        assert.ok(Math.abs(sparse[k]! - alone[k]!) <= 1e-12, `${count}: alone piece ${k}: ${sparse[k]} vs ${alone[k]}`);

      // Whole-face strain stays within the prepared face limit.
      for (const face of [0, 1]) {
        const corners = [indices[3 * face]!, indices[3 * face + 1]!, indices[3 * face + 2]!] as [number, number, number];
        const limit = prepareGarmentFaceLimit(
          rest,
          corners,
          [flat[3 * face]!, flat[3 * face + 1]!, flat[3 * face + 2]!],
          0.98 * 0.5,
        );
        assert.ok(limit !== null);
        assert.ok(measureGarmentStretch(sparse, limit).most <= limit.limit + 1e-9, `${count}: face ${face}`);
      }
    }
    // Through prepareGarmentSettle with a nonempty contact, the whole result equals
    // all component solves assembled in source order.
    const settled: number[][] = [];
    const skinZ: number = -0.002;
    const gap: number = 0.001;
    const expectedHeight: number = skinZ + gap + fabric.thickness;
    for (const count of [8, 16]) {
      const { rest, indices, flat } = makePieces(count);
      const posed = poseFirstPressed(rest);
      const skin = supportSkin(skinZ);
      const rawTouch = prepareGarmentTouch(
        AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3),
        skin.positions,
      );
      let nearCalls: number = 0;
      const touch = {
        ...rawTouch,
        near: (face: number, x: number, y: number, z: number, out: Float64Array): number => {
          ++nearCalls;
          return rawTouch.near(face, x, y, z, out);
        },
      };
      const sparse = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [],
        under: [{ touch, gap, solid: true }],
      });
      assert.deepEqual(sparse.errors, []);
      const result = posed.slice();
      nearCalls = 0;
      const residual = sparse.settle(result);
      assert.ok(nearCalls > 0, "the contact support was read");
      assert.ok(residual <= sparse.tolerance, `${count}: residual ${residual} exceeds ${sparse.tolerance}`);
      // No penetration: every point of the supported piece keeps the gap and one ply above the skin.
      const place = new Float64Array(8);
      for (let k: number = 0; k < 4; ++k) {
        const at: number = 3 * k;
        const clearance: number = rawTouch.near(
          rawTouch.own(result[at]!, result[at + 1]!, result[at + 2]!),
          result[at]!, result[at + 1]!, result[at + 2]!, place,
        );
        assert.ok(clearance >= gap + fabric.thickness - sparse.tolerance,
          `${count}: point ${k} clearance ${clearance} below ${gap + fabric.thickness}`);
      }
      // The deformed piece relaxed toward its rest width.
      assert.ok(result[3]! - result[0]! < 0.025, `${count}: width ${result[3]! - result[0]!}`);

      // Independent component solves assembled in source order.
      const assembled = posed.slice();
      for (let k: number = 0; k < count; ++k) {
        const component = prepareGarmentSettle({
          fabric,
          chart: rest.slice(12 * k, 12 * k + 12),
          indices: [0, 1, 2, 0, 2, 3],
          flat: flat.slice(6 * k, 6 * k + 6),
          stretch: 0.5, held: [], ties: [],
          under: k === 0 ? [{ touch: rawTouch, gap, solid: true }] : [],
        });
        assert.deepEqual(component.errors, []);
        const piecePose = posed.slice(12 * k, 12 * k + 12);
        const pieceSettled = piecePose.slice();
        const pieceResidual = component.settle(pieceSettled);
        if (k > 0) assert.deepEqual(pieceSettled, piecePose);
        else assert.ok(pieceResidual <= component.tolerance);
        assembled.set(pieceSettled, 12 * k);
      }
      for (let k: number = 0; k < result.length; ++k)
        assert.ok(Math.abs(result[k]! - assembled[k]!) <= 1e-12,
          `${count}: ${k}: ${result[k]} vs ${assembled[k]}`);
      settled.push([...result]);
    }
    for (const [k, value] of settled[0]!.entries())
      assert.ok(Math.abs(value - settled[1]![k]!) <= 1e-12, `settled ${k}: ${value} beside 7, ${settled[1]![k]} beside 15`);
    // A pressed piece without stretch rests exactly at the skin plane plus gap and one ply.
    {
      const { rest, indices, flat } = makePieces(2);
      const pressed = rest.map((value, k) => (k < 12 && k % 3 === 2 ? value - 0.001 : value));
      const skin = supportSkin(skinZ);
      const touch = prepareGarmentTouch(
        AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, skin.positions.length / 3),
        skin.positions,
      );
      const { settle, tolerance } = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [],
        under: [{ touch, gap, solid: true }],
      });
      const result = pressed.slice();
      assert.ok(settle(result) <= tolerance);
      for (let k = 0; k < 4; ++k)
        assert.ok(Math.abs(result[3 * k + 2]! - expectedHeight) <= tolerance,
          `plane check point ${k}: ${result[3 * k + 2]} instead of ${expectedHeight}`);
      for (let k = 0; k < 4; ++k) {
        assert.ok(Math.abs(result[3 * k]! - rest[3 * k]!) <= tolerance);
        assert.ok(Math.abs(result[3 * k + 1]! - rest[3 * k + 1]!) <= tolerance);
      }
      assert.deepEqual(result.slice(12), rest.slice(12));
    }
  });

  test("a tie between two pieces couples them into one active group and matches full relaxation", (): void => {
    for (const count of [8, 16]) {
      const { rest, indices, flat } = makePieces(count);
      const posed = poseFirstPressed(rest);
      const edges: number[] = indices.flatMap((p, k) => [p, indices[k - k % 3 + (k + 1) % 3]!]);
      const tie: readonly [number, number] = [3, 5];
      const tiedSides: Uint32Array = Uint32Array.from([...edges, ...tie]);
      const pairs: Uint32Array = tiedSides;
      const apart = (places: Float64Array, row: number): number => {
        const [a, b] = [3 * pairs[2 * row]!, 3 * pairs[2 * row + 1]!];
        return Math.hypot(places[b]! - places[a]!, places[b + 1]! - places[a + 1]!, places[b + 2]! - places[a + 2]!);
      };
      const asked: number[] = [];
      const sheet = prepareCarriedSheet({ fabric, indices, flat, held: [], ties: [tie] }, rest, tiedSides, {
        pairs,
        deformed: (places, rows) => {
          asked.push(rows.length);
          return rows.some((row) => Math.abs(apart(places, row) - apart(rest, row)) > 1e-9);
        },
      });
      const sparseOpened = openedFaces(indices.length / 3);
      const move = sheet.begin(posed.slice(), sparseOpened.limits);
      const places = posed.slice();
      for (let turn: number = 0; turn < 10; ++turn) move(places, []);
      // The tie joins pieces 0 and 1: both faces open, and the remaining count-2 pieces stay closed.
      assert.deepEqual(sparseOpened.opened, [0, 1, 2, 3]);
      assert.equal(asked.length, 1 + 10 * (count - 2), `${count}: asked ${asked.length}`);
      assert.deepEqual([...new Set(asked)].sort((a, b) => a - b), [6, 13]);
      // Full relaxation of the tied component alone, eager with no transport.
      const pieceIndices: number[] = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
      const pieceSides: Uint32Array = Uint32Array.from([
        ...pieceIndices.flatMap((p, k) => [p, pieceIndices[k - k % 3 + (k + 1) % 3]!]),
        ...tie,
      ]);
      const alone = prepareCarriedSheet(
        { fabric, indices: pieceIndices, flat: flat.slice(0, 12), held: [], ties: [tie] },
        rest.slice(0, 24),
        pieceSides,
      );
      const alonePlaces = posed.slice(0, 24);
      const aloneMove = alone.begin(alonePlaces, new Array<null>(4).fill(null));
      for (let turn: number = 0; turn < 10; ++turn) aloneMove(alonePlaces, []);
      for (let k: number = 0; k < 24; ++k)
        assert.ok(Math.abs(places[k]! - alonePlaces[k]!) <= 1e-12,
          `${count}: tied ${k}: ${places[k]} vs ${alonePlaces[k]}`);

      // Through prepareGarmentSettle the tie error and residual meet the stated tolerance.
      const settledTie = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [tie], under: [],
      });
      assert.deepEqual(settledTie.errors, []);
      const settled = posed.slice();
      const residual = settledTie.settle(settled);
      assert.ok(residual <= settledTie.tolerance, `${count}: tie residual ${residual}`);
      const tieAt = (at: Float64Array): number => {
        const [a, b] = [3 * tie[0], 3 * tie[1]];
        return Math.hypot(at[b]! - at[a]!, at[b + 1]! - at[a + 1]!, at[b + 2]! - at[a + 2]!);
      };
      assert.ok(Math.abs(tieAt(settled) - tieAt(rest)) <= settledTie.tolerance,
        `${count}: tie length ${tieAt(settled)} instead of ${tieAt(rest)}`);
      // Full relaxation of the tied component through prepareGarmentSettle.
      const component = prepareGarmentSettle({
        fabric, chart: rest.slice(0, 24), indices: pieceIndices, flat: flat.slice(0, 12),
        stretch: 0.5, held: [], ties: [tie], under: [],
      });
      assert.deepEqual(component.errors, []);
      const expected = posed.slice(0, 24);
      assert.ok(component.settle(expected) <= component.tolerance);
      for (let k: number = 0; k < 24; ++k)
        assert.ok(Math.abs(settled[k]! - expected[k]!) <= 1e-12,
          `${count}: settle tie ${k}: ${settled[k]} vs ${expected[k]}`);
      // Perturbing the tie length and undoing with a new preparation restores the rest pose.
      const restored = rest.slice();
      const undone = prepareGarmentSettle({
        fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [tie], under: [],
      });
      assert.equal(undone.settle(restored), 0);
      assert.deepEqual(restored, rest);
    }
  });

  test.each([8, 16])("changing the weld of two panels among %i agrees with eager relaxation and undo", (count) => {
    function solve(welded: boolean, lazy: boolean) {
      const source = makePieces(count);
      // The second panel touches the first along x=.02. A coincident
      // seam transfers no load until its two particles are shared.
      const rest = Array.from(source.rest);
      rest[12] = rest[21] = 0.02;
      rest[15] = rest[18] = 0.04;
      if (welded) rest.splice(12, 12, 0.04, 0, 0, 0.04, 0.02, 0);
      const chart = Float64Array.from(rest);
      const indices = source.indices.map((p) => !welded || p < 4 ? p :
        p < 8 ? [1, 4, 5, 2][p - 4]! : p - 2);
      const flat = indices.map((p) => ({ x: chart[3 * p]!, y: chart[3 * p + 1]! }));
      const pairs = edgeSides(indices);
      const sheet = prepareCarriedSheet({ fabric, indices, flat, held: [], ties: [] }, chart, pairs,
        lazy ? {
          pairs,
          deformed: (places, rows) => rows.some((row) => {
            const a = 3 * pairs[2 * row]!, b = 3 * pairs[2 * row + 1]!;
            return places[a]! - places[b]! !== chart[a]! - chart[b]!;
          }),
        } : undefined);
      assert.deepEqual(sheet.errors, []);
      const places = chart.slice();
      places[0] = places[9] = -0.005;
      const { opened, limits } = openedFaces(2 * count);
      const move = sheet.begin(places.slice(), limits);
      const turns: number[] = [];
      for (let i = 0; i < 10; ++i) turns.push(move(places, []).turns);
      assert.ok(places[3]! - places[0]! < 0.025);
      if (!welded && lazy) assert.deepEqual(places.slice(12), chart.slice(12));
      for (let face = 0; face < (welded ? 4 : 2); ++face) {
        const at = 3 * face;
        const limit = prepareGarmentFaceLimit(chart,
          [indices[at]!, indices[at + 1]!, indices[at + 2]!],
          [flat[at]!, flat[at + 1]!, flat[at + 2]!], 0.98 * 0.5);
        assert.ok(limit);
        assert.ok(measureGarmentStretch(places, limit).most <= limit.limit + 1e-9);
      }
      return { places, opened, turns };
    }
    const initial = solve(false, true);
    for (const welded of [true, false]) {
      const sparse = solve(welded, true);
      const eager = solve(welded, false);
      assert.deepEqual(sparse.opened, welded ? [0, 1, 2, 3] : [0, 1]);
      assert.equal(new Set(eager.opened).size, 2 * count);
      assert.deepEqual(sparse.turns, eager.turns);
      for (const [i, value] of sparse.places.entries())
        assert.ok(Math.abs(value - eager.places[i]!) <= 1e-12);
      if (!welded) assert.deepEqual(sparse, initial);
    }
  });

  test.each([8, 16])("a moving wall wakes, moves, releases and restores a piece like a fresh replay at %i", (count): void => {
    const { rest, indices, flat } = makePieces(count);
    const posed = poseFirst(rest);
    const sides: Uint32Array = edgeSides(indices);
    const apart = (places: Float64Array, row: number): number => {
      const [a, b] = [3 * sides[2 * row]!, 3 * sides[2 * row + 1]!];
      return Math.hypot(places[b]! - places[a]!, places[b + 1]! - places[a + 1]!, places[b + 2]! - places[a + 2]!);
    };
    const wallAt = (offset: number, on: boolean): {
      planes: Float64Array; on: Uint8Array; gaps: Float64Array;
    } => {
      const planes: Float64Array = Float64Array.from({ length: 16 * count }, (_, k) =>
        k % 4 === 2 ? 1 : k % 4 === 3 && Math.floor(k / 4) === 4 ? offset : 0);
      const wall = {
        planes,
        on: new Uint8Array(4 * count),
        gaps: new Float64Array(4 * count),
      };
      if (on) {
        wall.on[4] = 1;
        wall.gaps[4] = 0.02;
      }
      return wall;
    };
    const stages: readonly { offset: number; on: boolean; turns: number }[] = [
      { offset: 0, on: false, turns: 10 },
      { offset: 0, on: true, turns: 12 },
      { offset: 0.03, on: true, turns: 12 },
      { offset: 0, on: false, turns: 200 },
      { offset: 0.03, on: true, turns: 12 },
    ];
    const fresh = (prefix: number, eager = false): { places: Float64Array; opened: number[]; turns: number[] } => {
      const sheet = prepareCarriedSheet({ fabric, indices, flat, held: [], ties: [] }, rest, sides, eager ? undefined : {
        pairs: sides,
        deformed: (places, rows) => rows.some((row) => Math.abs(apart(places, row) - apart(rest, row)) > 1e-9),
      });
      const { opened, limits } = openedFaces(indices.length / 3);
      const move = sheet.begin(posed.slice(), limits);
      const places = posed.slice();
      const turns: number[] = [];
      for (let s: number = 0; s <= prefix; ++s) {
        const stage = stages[s]!;
        const wall = wallAt(stage.offset, stage.on);
        for (let t: number = 0; t < stage.turns; ++t) {
          const step = move(places, [wall]);
          turns.push(step?.turns ?? 0);
        }
      }
      return { places, opened, turns };
    };
    const sheet = prepareCarriedSheet({ fabric, indices, flat, held: [], ties: [] }, rest, sides, {
      pairs: sides,
      deformed: (places, rows) => rows.some((row) => Math.abs(apart(places, row) - apart(rest, row)) > 1e-9),
    });
    const liveOpened = openedFaces(indices.length / 3);
    const liveMove = sheet.begin(posed.slice(), liveOpened.limits);
    const live = posed.slice();
    const liveTurns: number[] = [];
    const eager = fresh(stages.length - 1, true);
    assert.equal(new Set(eager.opened).size, 2 * count);
    for (let s: number = 0; s < stages.length; ++s) {
      const stage = stages[s]!;
      const wall = wallAt(stage.offset, stage.on);
      for (let t: number = 0; t < stage.turns; ++t) {
        const step = liveMove(live, [wall]);
        liveTurns.push(step?.turns ?? 0);
      }
      const expected = fresh(s);
      assert.deepEqual(expected.opened, liveOpened.opened);
      assert.deepEqual(expected.turns, liveTurns);
      for (let k: number = 0; k < live.length; ++k)
        assert.ok(Math.abs(expected.places[k]! - live[k]!) <= 1e-12,
          `stage ${s} coordinate ${k}: ${live[k]} vs ${expected.places[k]}`);
      if (s === 0) {
        assert.deepEqual(liveOpened.opened, [0, 1]);
        assert.deepEqual(live.slice(12), posed.slice(12));
      } else if (s === 1 || s === 2 || s === 4) {
        assert.deepEqual(liveOpened.opened, [0, 1, 2, 3]);
        // Signed gap of the wall: the point stands one gap beyond the wall plane, within the
        // sheet solver's stopping residual (`ENOUGH = 1e-4` in prepareSheetRelaxing.ts).
        const target: number = stage.offset + 0.02;
        assert.ok(Math.abs(live[14]! - target) <= 1e-4,
          `stage ${s}: point 4 at ${live[14]} instead of ${target}`);
      } else {
        // Released: the piece moves back toward its rest height without any wall.
        assert.ok(live[14]! < 0.05 - 1e-4, `stage ${s}: point 4 still at ${live[14]}`);
        assert.ok(live[14]! > -1e-4, `stage ${s}: point 4 fell to ${live[14]}`);
      }
    }
    assert.ok(eager.opened.length > liveOpened.opened.length);
    assert.deepEqual(liveTurns, eager.turns);
    for (const [i, value] of live.entries())
      assert.ok(Math.abs(value - eager.places[i]!) <= 1e-12);
  });

  test("a support pose change between settlements follows the moved skin", (): void => {
    const count: number = 4;
    const { rest, indices, flat } = makePieces(count);
    const posed = rest.map((value, k) => (k < 12 && k % 3 === 2 ? value - 0.001 : value));
    const gap: number = 0.001;
    const skinA = supportSkin(-0.002);
    const skinB = supportSkin(-0.003);
    const touchA = prepareGarmentTouch(
      AutoMovieGeometryMeshFollow.prepareSheet(skinA.indices, skinA.positions.length / 3),
      skinA.positions,
    );
    const touchB = prepareGarmentTouch(
      AutoMovieGeometryMeshFollow.prepareSheet(skinB.indices, skinB.positions.length / 3),
      skinB.positions,
    );
    const live = prepareGarmentSettle({
      fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [],
      under: [{ touch: touchA, gap, solid: true }],
    });
    const first = posed.slice();
    assert.ok(live.settle(first) <= live.tolerance);
    // Move the support and carry the cloth toward the new pose, then settle again.
    touchA.pose(skinB.positions);
    const second = first.map((value, k) => (k % 3 === 2 ? value - 0.0015 : value));
    assert.ok(live.settle(second) <= live.tolerance);
    const fresh = prepareGarmentSettle({
      fabric, chart: rest, indices, flat, stretch: 0.5, held: [], ties: [],
      under: [{ touch: touchB, gap, solid: true }],
    });
    const expected = first.map((value, k) => (k % 3 === 2 ? value - 0.0015 : value));
    assert.ok(fresh.settle(expected) <= fresh.tolerance);
    for (let k: number = 0; k < second.length; ++k)
      assert.ok(Math.abs(second[k]! - expected[k]!) <= 1e-12,
        `support pose change ${k}: ${second[k]} vs ${expected[k]}`);
    // Independent plane check: the supported piece rests at the moved skin plus gap and ply.
    const expectedHeight: number = -0.003 + gap + fabric.thickness;
    for (let k: number = 0; k < 4; ++k)
      assert.ok(Math.abs(second[3 * k + 2]! - expectedHeight) <= live.tolerance,
        `point ${k} height ${second[3 * k + 2]} instead of ${expectedHeight}`);
  });
});
