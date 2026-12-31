import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseClose } from "./ILooseClose";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { limitMoves } from "./limitMoves";
import { prepareLoose } from "./prepareLoose";
import { runLoose } from "./runLoose";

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

test("reads a pair again only after one of its points has moved", () => {
  // Gap 40 makes the limit 2 * 17/40 * 40 = 34 exact. Pair A closes by 36 and pair B stays still.
  const before = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  const places = Float64Array.of(0, -36, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  const lightness = Float64Array.of(1, 1, 1, 1);
  const pair = (first: number): ILooseClose => ({
    points: [first, first + 1], shares: [1, -1], own: 1, up: [0, 1, 0], gap: 40, need: 1,
    still: null, cross: null as never,
  });
  let read = 0;
  const workspace = { work: { debit: () => { ++read; } } } as never;
  const result = limitMoves({ places, before, lightness, workspace }, [pair(0), pair(2)]);
  // Both pairs, then only the moved pair again.
  assert.equal(read, 3);
  assert.deepEqual(result, { closes: 34 / 40, cut: 1 });
  assert.deepEqual(places, Float64Array.of(0, -35, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0));
});

test("goes on past three passes while a possible crossing still shrinks", () => {
  // Seven points over each other, one gap of 1 between neighbours. The lowest is held, the highest goes 3 down.
  // Six gaps admit 6 * 0.85 = 5.1 of closing, so all of it can be taken in without any pair crossing.
  const count = 7;
  const before = new Float64Array(3 * count);
  const places = new Float64Array(3 * count);
  const lightness = new Float64Array(count).fill(1);
  lightness[0] = 0;
  lightness[count - 1] = 0;
  places[3 * (count - 1) + 1] = -3;
  const close: ILooseClose[] = Array.from({ length: count - 1 }, (_, low) => ({
    points: [low + 1, low], shares: [1, -1], own: 1, up: [0, 1, 0], gap: 1, need: 0,
    still: null, cross: null as never,
  }));
  const { closes } = limitMoves({ places, before, lightness }, close);
  assert.ok(closes <= 1, `closes=${closes}`);
  for (let low = 0; low + 1 < count; ++low)
    assert.ok(places[3 * low + 1]! - places[3 * (low + 1) + 1]! <= 1, `pair ${low} may have crossed`);
  assert.equal(places[1], 0);
  assert.equal(places[3 * (count - 1) + 1], -3);
});

describe("limitMoves momentum, angular momentum, and passive non-pumping invariants", (): void => {
  test("Establish whether a residual mesh crossing survives a production step", () => {
    const interval = { start: 0, end: 1 / 1024 };
    const gap = 1 / 1024;
    const curve = (kind: IAutoMovieStagedCurve["kind"], values: number[], speed = 0): IAutoMovieStagedCurve => ({
      kind, width: values.length as 3 | 4, times: Float64Array.of(0, 1),
      coefficients: Float64Array.from(values.flatMap((v, i) => [v, i === 2 ? speed : 0, 0, 0])),
    });
    const failures: number[] = [];
    for (const count of [8, 16]) {
      for (const reverse of [false, true]) {
        const layers = Array.from({ length: count }, (_, i) => reverse ? count - 1 - i : i);
        for (const pinned of [true, false]) {
          const report = createFindingReport("stack");
          const one = prepareLoose(report, {
            bodies: [...layers, count + 100].map((body) => {
              const z = body * gap;
              const led = !body || (pinned && body === count - 1);
              const rig: IAutoMovieResolvedRig = {
                rig: {
                  type: "rig", id: String(body), links: [{ id: "root", mass: null, solids: [] }],
                  materials: [{ id: "cloth" }],
                  loose: [{
                    type: "sheet", id: "layer", material: "cloth", density: 1,
                    thickness: gap / 4, stretch: 1000, shear: 500, bend: 0, damping: 0,
                    triangles: Uint32Array.of(0, 1, 2),
                    rest: Float64Array.of(0, 0, z, 1, 0, z, 0, 1, z),
                    fixed: led ? [{ link: "root", points: Uint32Array.of(0, 1, 2) }] : [],
                  }],
                },
                digest: String(body), links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
                coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
              };
              return { body, rig, loose: [0], shape: [], pieces: {
                body, interval, holder: -1, coordinates: [], still: new Float64Array(0),
                place: curve("place", [0, 0, 0], body === 0 ? 2 * count : 0),
                attitude: curve("attitude", [0, 0, 0, 1]),
              } };
            }),
            contacts: layers.filter((body) => body > 0).map((body) => ({
              statement: body, during: interval,
              a: [{ body: body - 1, link: null, loose: 0 }],
              b: [{ body, link: null, loose: 0 }],
              response: { type: "meets", friction: 0, restitution: 0 },
              resists: null, breaks: null,
            })),
            led: [], holds: [], changes: [], laws: [], start: [], interval,
            gravity: { x: 0, y: 0, z: 0 }, tolerance: { distance: gap / 8, angle: 0.1, time: 1e-6 }, most: 1e9,
          });
          const state = createState(one, layStart(one, 0), 0, one.rest);
          const run = runLoose(one, state, false, { left: 1e9 });
          const frame = run.spans[0]![0]!;
          assert.equal(frame.steps.length, 1);
          const end = frame.state.places;
          const height = (layer: number, vertex: number) =>
            end[9 * (reverse ? count - 1 - layer : layer) + 3 * vertex + 2]!;
          let least = gap;
          for (let v = 0; v < 3; ++v) {
            assert.equal(height(0, v), 2 * count * gap);
            if (pinned) assert.equal(height(count - 1, v), (count - 1) * gap);
            for (let i = 1; i < count; ++i)
              least = Math.min(least, height(i, v) - height(i - 1, v));
          }
          assert.deepEqual(end.subarray(9 * count), one.rest.subarray(9 * count));
          if (least <= 0) {
            assert.ok(frame.steps[0]!.way >= 1);
            assert.ok(frame.fault?.passes);
            assert.ok(report.findings.some(({ reason }) => reason.includes("times as far")));
          }
          if (pinned) assert.ok(least < 0);
          else failures.push(least / gap);
        }
      }
    }
    assert.ok(failures.every((min) => min > 0), JSON.stringify(failures));
  });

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
