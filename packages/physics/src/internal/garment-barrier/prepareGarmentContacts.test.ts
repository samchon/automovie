import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IGarmentObstacle } from "./IGarmentObstacle";
import { advanceGarmentPair } from "./advanceGarmentPair";
import { prepareGarmentContacts } from "./prepareGarmentContacts";

const CLEARANCE: number = 0.01;
const SIDE: number = 4;

/** A level plate at the given height, under one corner of the sheet. */
function plate(x: number, height: number): IGarmentObstacle {
  return {
    positions: [x, height, 0, x + 0.4, height, 0, x, height, 0.4],
    indices: [0, 2, 1],
    clearance: CLEARANCE,
  };
}

/** How far a level sheet at height 1 falls before it meets the plates. */
function fall(obstacles: readonly IGarmentObstacle[], limit: number): number {
  const indices: number[] = [];
  for (let i: number = 0; i < SIDE; ++i)
    for (let j: number = 0; j < SIDE; ++j) {
      const at: number = i * (SIDE + 1) + j;
      indices.push(at, at + 1, at + SIDE + 1, at + 1, at + SIDE + 2, at + SIDE + 1);
    }
  const count: number = (SIDE + 1) ** 2;
  const contacts = prepareGarmentContacts({
    count, held: new Set(), indices, rest: (): number => 1, obstacles, thickness: 0.001, activation: 0.001,
  });
  for (let i: number = 0; i < count; ++i) {
    contacts.positions.set([i % (SIDE + 1), 1, Math.floor(i / (SIDE + 1))], 3 * i);
    contacts.steps.set([0, -1, 0], 3 * i);
  }
  return contacts.advance(limit);
}

/** A square of n by n cells at the height that a function gives. */
const grid = (n: number, size: number, y: (x: number, z: number) => number): { positions: number[]; indices: number[] } => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= n; ++j) {
      const [x, z] = [size * i / n, size * j / n];
      positions.push(x, y(x, z), z);
      if (i === n || j === n) continue;
      const a: number = i * (n + 1) + j;
      indices.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
    }
  return { positions, indices };
};

describe("prepareGarmentContacts", () => {
  it("stops a falling sheet before the nearest surface, in whatever order they come", () => {
    const high: IGarmentObstacle = plate(2.3, 0.7);
    const others: IGarmentObstacle[] = [plate(0.3, 0.1), plate(1.3, 0.4), plate(3.3, 0.2)];
    for (const obstacles of [[high, ...others], [...others, high]]) {
      const time: number = fall(obstacles, 1);
      assert.ok(time <= 0.3 - CLEARANCE, `${time}`);
      assert.ok(time > 0.8 * (0.3 - CLEARANCE), `${time}`);
    }
    // Without the nearest one the sheet falls on to the next.
    const next: number = fall(others, 1);
    assert.ok(next <= 0.6 - CLEARANCE && next > 0.8 * (0.6 - CLEARANCE), `${next}`);
    // A fall that ends above every surface is not cut.
    assert.equal(fall([high, ...others], 0.25), 0.25);
  });

  it("matches exact advance and collect bounds on large stationary obstacle meshes (> 2048 triangles)", () => {
    // 40 x 40 grid = 3,200 triangles spanning x in [0, 4], z in [0, 4] at y = 0.7.
    const cols: number = 40;
    const rows: number = 40;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let r: number = 0; r <= rows; ++r) {
      for (let c: number = 0; c <= cols; ++c) {
        positions.push((4 * c) / cols, 0.7, (4 * r) / rows);
      }
    }
    for (let r: number = 0; r < rows; ++r) {
      for (let c: number = 0; c < cols; ++c) {
        const a: number = r * (cols + 1) + c;
        const b: number = a + 1;
        const d: number = a + cols + 1;
        const e: number = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
    const denseFloor: IGarmentObstacle = { positions, indices, clearance: CLEARANCE };
    const time: number = fall([denseFloor], 1);
    assert.ok(time <= 0.3 - CLEARANCE, `${time}`);
    assert.ok(time > 0.8 * (0.3 - CLEARANCE), `${time}`);
    assert.equal(fall([denseFloor], 0.25), 0.25);
  });

  it("reports each first impact once, and a known one only by its share", () => {
    const [sheet, apex] = [[0, 0, 0, 1, 0, 0, 0, 0, 1], [0.25, -0.5, 0.25]];
    const contacts = prepareGarmentContacts({
      count: 3, held: new Set(), indices: [0, 1, 2], rest: (): number => 1, thickness: 0.001, activation: 0.001,
      obstacles: [{ positions: [...apex, 0.3, -2, 0.2, 0.2, -2, 0.3], indices: [0, 1, 2], clearance: CLEARANCE }],
    });
    contacts.positions.set(sheet);
    for (let i: number = 0; i < 3; ++i) contacts.steps.set([0, -1, 0], 3 * i);
    const first = contacts.impacts(() => false);
    assert.ok(first.share <= 0.5 - CLEARANCE && first.share > 0.8 * (0.5 - CLEARANCE), `${first.share}`);
    assert.deepEqual(first.pairs.map(({ edges, vertices }) => ({ edges, vertices })), [
      { edges: false, vertices: [3, 0, 1, 2] },
    ]);
    assert.equal(first.pairs[0]!.time, first.share);
    const again = contacts.impacts((edges, a) => !edges && a === 3);
    assert.equal(again.share, first.share);
    assert.ok(again.pairs.every(({ edges, vertices: [a] }) => edges || a !== 3));
    contacts.steps.fill(0);
    assert.deepEqual(contacts.impacts(() => false), { share: 1, pairs: [] });
  });

  it("keeps every pair of a creeping sheet that a new search would find", () => {
    // Fine enough for the self grid, above a floor fine enough for the indexed skin.
    const [side, cells] = [12, 40];
    const floor = grid(cells, 0.4, (x, z) => 0.004 * Math.sin(40 * x) * Math.cos(30 * z));
    const sheet = grid(side, 0.3, (x) => 0.015 + 0.02 * x);
    const create = () => prepareGarmentContacts({
      count: sheet.positions.length / 3, held: new Set(), indices: sheet.indices, rest: (): number => 0.02,
      obstacles: [{ ...floor, clearance: 0.002 }], thickness: 0.001, activation: 0.001,
    });
    const creeping = create();
    creeping.positions.set(sheet.positions);
    const name = (pairs: ReturnType<typeof creeping.collect>): string[] =>
      pairs.map(({ edges, vertices, type }) => `${edges}:${vertices}:${type}`).sort();
    let met: number = 0;
    for (let step: number = 0; step < 24; ++step) {
      // One long step in between leaves the list behind.
      const pace: number = step === 12 ? 0.012 : 0.0012;
      for (let i: number = 0; i < sheet.positions.length; i += 3)
        creeping.steps.set([pace * Math.sin(i + step), -pace * (0.4 + 0.3 * Math.cos(i * step)), pace * Math.cos(2 * i + step)], i);
      const fresh = create();
      fresh.positions.set(creeping.positions);
      fresh.steps.set(creeping.steps);
      const [kept, found] = [creeping.collect(), fresh.collect()];
      assert.deepEqual(name(kept), name(found));
      met += found.length;
      const [part, whole] = [creeping.advance(1), fresh.advance(1)];
      for (const share of [part, whole]) {
        const probe = create();
        probe.positions.set(creeping.positions.map((x, i) => x + share * creeping.steps[i]!));
        assert.ok(probe.collect().every(({ edges, vertices, offset }) =>
          advanceGarmentPair(edges, vertices, probe.positions, probe.steps, offset, 1) === 1));
      }
      for (let i: number = 0; i < sheet.positions.length; ++i) creeping.positions[i]! += part * creeping.steps[i]!;
    }
    assert.ok(met > 0);
  });

  it("lists the pairs of a few straying vertices anew beside a moving floor", () => {
    const floor = grid(12, 0.4, (x, z) => 0.004 * Math.sin(40 * x) * Math.cos(30 * z));
    // The second sheet has more faces than a list without a grid takes.
    for (const side of [5, 12]) {
      const sheet = grid(side, 0.3, (x) => 0.006 + 0.02 * x);
      const size: number = sheet.positions.length;
      const create = () => prepareGarmentContacts({
        count: size / 3, held: new Set(), indices: sheet.indices, rest: (): number => 0.02,
        obstacles: [{ ...floor, clearance: 0.002 }], thickness: 0.001, activation: 0.001, moving: true,
      });
      const lasting = create();
      lasting.positions.set(sheet.positions);
      let met: number = 0;
      for (let step: number = 0; step < 24; ++step) {
        lasting.steps.fill(0);
        for (let i: number = 1; i < size; i += 3) lasting.steps[i] = -1e-4;
        // The floor leaves its boxes once, and two vertices leave theirs in most steps.
        for (let i: number = size + 1; i < lasting.steps.length; i += 3) lasting.steps[i] = step === 12 ? 0.008 : 1e-5;
        for (const vertex of [step, 2 * step + 7])
          lasting.steps.set([0.03 * Math.sin(step), -0.01, 0.03 * Math.cos(step)], 3 * (vertex % (size / 3)));
        const fresh = create();
        fresh.positions.set(lasting.positions);
        fresh.steps.set(lasting.steps);
        const [kept, found] = [lasting, fresh].map((one) => {
          const { share, pairs } = one.impacts(() => false);
          return { share, pairs: pairs.length, near: one.collect().map(({ edges, vertices }) => edges + ":" + vertices).sort() };
        });
        assert.deepEqual(kept!.near, found!.near);
        assert.equal(kept!.share, found!.share);
        met += found!.pairs;
        for (let i: number = 0; i < lasting.positions.length; ++i)
          lasting.positions[i]! += 0.5 * found!.share * lasting.steps[i]!;
      }
      assert.ok(met > 0);
    }
  });
});
