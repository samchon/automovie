import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { cylinderSides } from "./cylinderSides";
import { cylinderSpread } from "./cylinderSpread";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { prepareClearancePart } from "./prepareClearancePart";
import { prepareClearanceReader } from "./prepareClearanceReader";
import { readLinkDistance } from "./readLinkDistance";

function sphere(radius: number, x: number = 0, y: number = 0): IAutoMovieRigSolid {
  return {
    kind: "sphere", id: `${radius}:${x}:${y}`, material: "stone", radius,
    transform: { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

test("overlapping sphere bounds select the least gap before breaking ties in link order", (): void => {
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const step = Number.EPSILON / 2;
  const offset = 1 / (1 << 30);
  for (const [right, left, distance, tie] of [
    [sphere(0.125, 2), sphere(0.125 + 3 * step / 4, -2), 1 - step, false],
    // Both gaps lie strictly above 1 and round to 1.
    [sphere(0.125, 2, offset), sphere(0.125, -2, offset / 2), 1, false],
    [sphere(0.125, 2, offset), sphere(0.125, -2, offset), 1, true],
  ] as const) {
    for (const solids of [[right, left], [left, right]]) {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [[sphere(0.875)], solids].map((row) => ({ parent: -1, line: null, solids: row })),
      });
      assert.ok(prepared.success);
      const reader = prepareClearanceReader(prepared.value);
      for (const cutoff of [undefined, 1, 1 + Number.EPSILON]) {
        const hit = reader.readPair("apart", 0, 1, 0, places, cutoff);
        assert.equal(hit.exact, cutoff !== 1 || distance < 1);
        if (!hit.exact) continue;
        assert.equal(hit.distance, distance);
        assert.equal(hit.normal.x, tie && solids[0] === right ? 1 : -1);
      }
    }
  }
});

test("a spherical wall takes the outermost corner even when both margins round alike", (): void => {
  const offset = 1 / (1 << 30);
  const capsule: IAutoMovieRigSolid = {
    kind: "capsule", id: "rod", material: "stone", radius: 0.5, halfLength: 2,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  for (const inner of [[capsule], [sphere(0.5, 0, -2), sphere(0.5, 0, 2)]]) {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [inner, [sphere(3.5)]].map((solids) => ({ parent: -1, line: null, solids })),
    });
    assert.ok(prepared.success);
    const reader = prepareClearanceReader(prepared.value);
    for (const side of [1, -1, 0]) {
      // Both centre distances exceed 2 by less than half a step below 1.
      const places = Float64Array.of(offset, side * offset * offset / 16, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
      const hit = reader.readPair("inside", 0, 1, 0, places, 1);
      assert.ok(hit.exact);
      assert.equal(hit.distance, 1);
      assert.equal(hit.normal.y, side > 0 ? 1 : -1);
      assert.equal(hit.pointA.y, hit.normal.y * 2.5);
      assert.equal(hit.pointB.y, hit.normal.y * 3.5);
    }
  }
});

test("a spherical wall retains a breach below the spacing of the centre distance", (): void => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [sphere(0.5), sphere(1.5)].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const bit = Number.EPSILON / 2;
  const places = Float64Array.of(1, 0, 0, 0, 0, 0, 1, -bit, 0, 0, 0, 0, 0, 1);
  const result = AutoMoviePhysicsClearanceProof.prove({
    bodies: prepared.value, pairs: [{ type: "inside", a: 0, b: 1, gap: 0 }],
    domain: [{ from: 0, to: 0 }], resolution: Float64Array.of(0.5),
    slack: 1e-20, most: 1, until: "first",
    place: (_, out) => out.set(places), vary: (_, __, out) => out.fill(0),
  });
  assert.ok(result.success);
  const answer = result.value[0]!;
  assert.equal(answer.type, "below");
  const breach = answer.spans[0]!.worst!;
  assert.equal(breach.at[0], 0);
  assert.equal(breach.distance, -bit);
  assert.equal(breach.normal.x, 1);
  const reader = prepareClearanceReader(prepared.value);
  for (const shift of [-bit, 0, bit]) {
    places[7] = shift;
    const hit = reader.readPair("inside", 0, 1, 0, places);
    assert.equal(hit.exact, true);
    assert.equal(hit.distance, shift);
    assert.equal(hit.normal.x, 1);
  }
});

test("distinguishes proven gaps, contact and uncertainty for affine capsule enclosures", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const transform = { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  // The cube encloses a unit ball with support excess sqrt(3) - 1.
  // Stretching both by the same map scales that bound by its largest axis.
  const crown = (height: number, exactBox: boolean = false): IAutoMovieRigSolid => ({
    kind: "hull", id: "crown", material: "leaves", transform,
    points: [-1, 1].flatMap((x) => [-height, height].flatMap((y) =>
      [-1, 1].map((z) => ({ x, y, z })))),
    ...(!exactBox && { affineCapsule: {
      a: origin, b: origin, radii: { x: 1, y: height, z: 1 },
      excess: 0.75 * Math.max(1, height),
    } }),
  });
  const sphere = (radius: number): IAutoMovieRigSolid => ({
    kind: "sphere", id: "probe", material: "stone", radius, transform,
  });
  const ask = (type: "apart" | "inside", a: IAutoMovieRigSolid, b: IAutoMovieRigSolid, x: number, y = 0) => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [a, b].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
    });
    assert.ok(prepared.success);
    const places = Float64Array.of(x, y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const result = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value, pairs: [{ type, a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 1 }], resolution: Float64Array.of(0.5),
      slack: 0.001, most: 16, until: "whole",
      place: (_, out) => out.set(places), vary: (_, __, out) => out.fill(0),
    });
    assert.ok(result.success);
    const answer = result.value[0]!;
    if (answer.type === "undecided") {
      assert.ok(answer.spans.length > 0 && answer.spans.every((s) => s.worst === null));
      assert.ok(answer.reason);
    }
    const reader = prepareClearanceReader(prepared.value);
    const reading = reader.readPair(type, 0, 1, 0, places);
    assert.deepEqual(reader.readPair(type, 0, 1, 0, places), reading);
    return [answer.type, reading.exact];
  };
  const tip = sphere(0.05);
  const tall = crown(2);
  const short = crown(0.5);
  const wall = crown(1.125);
  assert.deepEqual([
    ask("apart", tip, tall, 2),
    ask("apart", sphere(0.5), short, 0),
    ask("apart", tip, tall, 0.95, 1),
    ask("apart", short, tip, 0.9, 0.2),
    ask("apart", wall, wall, 0.75),
    ask("inside", tip, wall, 0),
    ask("inside", tip, wall, 1.25),
    ask("inside", tip, wall, 0.8),
    ask("inside", wall, box(1.1, 0), 0),
    ask("apart", tip, crown(2, true), 0.95, 1),
    ask("apart", tip, tall, 0.95, 1),
  ], [
    ["clear", false], ["below", false], ["undecided", false],
    ["undecided", false], ["undecided", false],
    ["clear", false], ["below", false], ["undecided", false],
    ["undecided", false], ["below", true], ["undecided", false],
  ]);
});

test.each([8, 16])("prepares %i selected affine enclosures once across repeated pose reads", (count) => {
  const origin = { x: 0, y: 0, z: 0 };
  const transform = { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const reads = new Uint32Array(count + 1);
  const capsule = { a: origin, b: origin, radii: { x: 1, y: 0.5, z: 1 }, excess: 0.75 };
  const links = Array.from({ length: count + 1 }, (_, index) => ({
    parent: -1, line: null, solids: [{
      kind: "hull" as const, id: String(index), material: "leaf", transform,
      points: [-1, 1].flatMap((x) => [-0.5, 0.5].flatMap((y) =>
        [-1, 1].map((z) => ({ x, y, z })))),
      get affineCapsule() {
        ++reads[index]!;
        return capsule;
      },
    }],
  }));
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
  assert.ok(prepared.success);
  reads.fill(0);
  const read = AutoMoviePhysicsClearance.prepare({
    bodies: prepared.value,
    pairs: Array.from({ length: count - 1 }, (_, i) => ({
      type: "apart" as const, a: 0, b: i + 1, gap: 0,
    })),
  });
  const initial = reads.slice();
  const places = new Float64Array(7 * links.length);
  for (let i = 0; i < links.length; ++i) places[7 * i + 6] = 1;
  for (const x of [1.75, 4, 1.75]) {
    places[0] = x;
    const result = read(places);
    assert.ok(result.success);
    assert.equal(result.value.length, count - 1);
    assert.ok(result.value.every((row) => !row.exact && Math.abs(row.distance - (x - 2)) < 1e-12));
    assert.deepEqual(reads, initial);
  }
  assert.deepEqual([...initial], [...Array(count).fill(1), 0]);
});

test("the least even prism is found on both sides of a spread boundary", () => {
  const out = (n: number) => cylinderSpread(1, n);
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({
    links: [{ parent: -1, line: null, solids: [{
      kind: "cylinder", radius: 1, halfLength: 1, id: "tube", material: "stone",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }] }],
  });
  assert.ok(bodies.success);
  for (const count of [4, 6, 64, 630]) {
    const edge = out(count);
    for (const limit of [AutoMovieGeometryMath.adjacentFloat64(edge, false), edge, AutoMovieGeometryMath.adjacentFloat64(edge, true)]) {
      const seen = new Set<number>();
      const actual = cylinderSides(1, limit, (sides) => {
        assert.ok(!seen.has(sides));
        seen.add(sides);
        return out(sides);
      });
      const expected = limit < edge ? count + 2 : count;
      assert.deepEqual(actual, { sides: expected, excess: out(expected) });
      // A formula gives the count, and its neighbours decide the rounding. A search asks up to 17 prisms.
      assert.ok(seen.size <= 3, `${seen.size} prisms for ${expected} sides`);
      const part = prepareClearancePart(bodies.value, 0, 8 * limit);
      const solid = part.solids[0]!;
      assert.ok(solid.type === "convex");
      assert.equal(solid.corners.count, 2 * expected);
      assert.equal(solid.spread, out(expected));
      assert.equal(part.hull?.length, 8 * expected);
      assert.equal(solid.corners === bodies.value.cores[0]![0], expected === 64);
    }
  }
});

const box = (half: number, x: number): IAutoMovieRigSolid => ({
  kind: "box", id: `box-${x}`, material: "stone", halfExtents: { x: half, y: half, z: half },
  transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});

test("a positive allowance below the spacing of the gap still admits the boundary", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [0, 1].map((i) => ({
      parent: -1, line: null, solids: [{
        kind: "sphere" as const, id: String(i), material: "stone", radius: 0.5,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    })),
  });
  assert.ok(prepared.success);
  const { readPair } = prepareClearanceReader(prepared.value);
  for (const gap of [-0.5, 1]) {
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1 + gap, 0, 0, 0, 0, 0, 1);
    for (const i of [0, 1]) {
      const read = (near?: number) => readPair("apart", i, 1 - i, gap, places, near);
      const full = read();
      assert.equal(full.distance, gap);
      assert.ok(full.exact);
      assert.deepEqual(read(Number.EPSILON / 16), full);
      assert.equal(read(0).exact, false);
      assert.deepEqual(read(Infinity), full);
    }
  }
});

test("a containment row stops as soon as a wall reaches the cutoff or ties the winner", (): void => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [[2, 1], [5, 4, 3]].map((radii) => ({
      parent: -1, line: null, solids: radii.map((radius): IAutoMovieRigSolid => ({
        kind: "sphere", id: String(radius), material: "stone", radius,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      })),
    })),
  });
  assert.ok(prepared.success);
  const inner = gatherClearanceSolids(prepared.value, 0) as IClearanceConvex[];
  const walls = gatherClearanceSolids(prepared.value, 1);
  const work = createClearanceWorkspace([...inner, ...walls]);
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  let reads: number = 0;
  const counted = inner.map((one) => ({ ...one, get corners() {
    ++reads;
    return one.corners;
  } }));
  for (const [within, visits] of [[3, 2], [10, 4], [2, 2], [Infinity, 4]] as const) {
    reads = 0;
    assert.equal(readLinkDistance("inside", counted, 0, walls, 7, places, within, work), within > 3);
    assert.equal(reads, visits);
    if (within > 3) assert.equal(work.best.distance, 3);
  }
  const best = structuredClone(work.best);
  reads = 0;
  assert.ok(readLinkDistance("inside", counted.reverse(), 0, walls.reverse(), 7, places, 10, work));
  assert.equal(reads, 6);
  assert.deepEqual(work.best, best);
});

test("equal margins retain the first witness in either order", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [[[1, -0.5], [1, 0.5]], [[5, 0], [4, 0], [3, 0]]].map((row) => ({
      parent: -1, line: null, solids: row.map(([radius, x]): IAutoMovieRigSolid => ({
        kind: "sphere", id: `${radius}:${x}`, material: "stone", radius: radius!,
        transform: { position: { x: x!, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      })),
    })),
  });
  assert.ok(prepared.success);
  const inner = gatherClearanceSolids(prepared.value, 0) as IClearanceConvex[];
  const walls = gatherClearanceSolids(prepared.value, 1);
  const work = createClearanceWorkspace([...inner, ...walls]);
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const witnesses = new Set<number>();
  for (const first of [0, 1]) {
    assert.ok(readLinkDistance("inside", [inner[first]!], 0, walls, 7, places, 10, work));
    const best = structuredClone(work.best);
    assert.equal(best.distance, 3.5);
    witnesses.add(best.pointA.x);
    let reads = 0;
    const both = [inner[first]!, inner[1 - first]!].map((one) => ({
      ...one, get corners() { ++reads; return one.corners; },
    }));
    assert.ok(readLinkDistance("inside", both, 0, walls, 7, places, 10, work));
    assert.deepEqual(work.best, best);
    assert.equal(reads, 4);
  }
  assert.equal(witnesses.size, 2);
});

test("of several walls the one that holds a solid best gives its witness, and each wall is read once", (): void => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [[box(0.1, 0), box(0.1, 0.3)], [box(1, -0.5), box(1, 0.5), box(1, 0.2)]].map((solids) => ({ parent: -1, line: null, solids })),
  });
  assert.ok(prepared.success);
  const [inner, walls] = [0, 1].map((link) => gatherClearanceSolids(prepared.value, link) as IClearanceConvex[]);
  const places: Float64Array = Float64Array.of(1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  let reads: number = 0;
  const counted: readonly IClearanceSolid[] = inner!.map((one) => ({ ...one, get corners() {
    ++reads;
    return one.corners;
  } }));
  const read = (a: readonly IClearanceSolid[], b: readonly IClearanceSolid[]): IClearanceReadout => {
    const work = createClearanceWorkspace([...inner!, ...walls!]);
    assert.ok(readLinkDistance("inside", a, 0, b, 7, places, 10, work));
    return work.best;
  };
  // The outer box reaches 1.4 along x, and only the wall that ends at 1.5 holds it.
  const alone: IClearanceReadout = read([inner![1]!], [walls![1]!]);
  assert.ok(Math.abs(alone.near - 0.1) < 1e-12);
  let corners: number = 0;
  const wall = walls![1]!;
  const oncePerCorner: IClearanceConvex = { ...wall, get corners() {
    ++corners;
    return wall.corners;
  } };
  assert.deepEqual(read([inner![1]!], [oncePerCorner]), alone);
  assert.equal(corners, inner![1]!.corners.count);
  corners = 0;
  assert.deepEqual(read([inner![1]!], [wall, oncePerCorner]), { ...alone, far: Infinity });
  assert.ok(0 < corners && corners <= inner![1]!.corners.count);
  reads = 0;
  read([counted[0]!], [walls![0]!]);
  const once: number = reads;
  assert.ok(once > 0);
  for (const order of [[0, 1, 2], [1, 0, 2], [2, 0, 1]]) {
    reads = 0;
    const together: IClearanceReadout = read(counted, order.map((wall) => walls![wall]!));
    assert.equal(reads, once * counted.length * order.length);
    // Several walls may hold together what none holds alone, so no greatest distance is known.
    assert.deepEqual(together, { ...alone, far: Infinity });
  }
});
