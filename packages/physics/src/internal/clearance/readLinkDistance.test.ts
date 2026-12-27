import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { cylinderSides, gatherClearanceSolids } from "./gatherClearanceSolids";
import { readLinkDistance } from "./readLinkDistance";

test("the least even prism is found on both sides of a spread boundary", () => {
  const out = (n: number) => 1 / AutoMovieGeometryMath.cos(Math.PI / n) - 1;
  for (const count of [4, 6, 64, 630]) {
    const edge = out(count);
    for (const limit of [AutoMovieGeometryMath.adjacentFloat64(edge, false), edge, AutoMovieGeometryMath.adjacentFloat64(edge, true)]) {
      const seen = new Set<number>();
      const actual = cylinderSides((sides) => {
        assert.ok(!seen.has(sides));
        seen.add(sides);
        return out(sides);
      }, limit);
      const expected = limit < edge ? count + 2 : count;
      assert.deepEqual(actual, { sides: expected, excess: out(expected) });
      assert.ok(seen.size <= 17);
    }
  }
});

const box = (half: number, x: number): IAutoMovieRigSolid => ({
  kind: "box", id: `box-${x}`, material: "stone", halfExtents: { x: half, y: half, z: half },
  transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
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
  assert.ok(readLinkDistance("inside", counted.reverse(), 0, walls.reverse(), 7, places, 10, work));
  assert.deepEqual(work.best, best);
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
