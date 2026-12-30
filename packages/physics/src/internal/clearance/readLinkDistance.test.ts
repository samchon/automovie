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
import { readSolidDistance } from "./readSolidDistance";

function sphere(radius: number, x: number = 0, y: number = 0): IAutoMovieRigSolid {
  return {
    kind: "sphere", id: `${radius}:${x}:${y}`, material: "stone", radius,
    transform: { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

const large = 4 / Number.EPSILON;
const halfStep = Number.EPSILON / 2;

function rod(y: number, halfLength: number, radius = 0.5, x = 0): IAutoMovieRigSolid {
  return {
    kind: "capsule", id: `rod:${halfLength}`, material: "stone", radius, halfLength,
    transform: { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

function atRest(first: IAutoMovieRigSolid[], second: IAutoMovieRigSolid) {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [first, [second]].map((solids) => ({ parent: -1, line: null, solids })),
  });
  assert.ok(prepared.success);
  const bodies = prepared.value;
  return {
    bodies,
    reader: prepareClearanceReader(bodies),
    prove(type: "inside" | "apart", a: number, gap: number, places: Float64Array) {
      const proof = AutoMoviePhysicsClearanceProof.prove({
        bodies, pairs: [{ type, a, b: 1 - a, gap }],
        domain: [{ from: 0, to: 0 }], resolution: Float64Array.of(0.5),
        slack: 1e-20, most: 1, until: "whole",
        place: (_, out) => out.set(places), vary: (_, __, out) => out.fill(0),
      });
      assert.ok(proof.success);
      return proof.value[0]!;
    },
  };
}

test.each([-1, 1])("adjacent gap endpoints retain a signed residual in direction %i", (sign) => {
  const step = sign * 2 ** -54;
  const { reader } = atRest([sphere(0.5)], sphere(0.5));
  const places = Float64Array.of(-step, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1);
  const hit = reader.readPair("apart", 0, 1, 0, places);
  assert.equal(hit.distance, 1);
  places[0] = 0;
  const tie = reader.readPair("apart", 1, 0, 0, places);
  assert.deepEqual([hit.near, hit.far], sign > 0 ? [1, 1 + Number.EPSILON] : [1 - halfStep, 1]);
  assert.deepEqual(hit.residual, { near: step, far: step });
  assert.ok(hit.projection);
  assert.equal(JSON.stringify(hit), JSON.stringify({ ...hit }));
  assert.equal(Object.hasOwn({ ...hit }, "projection"), false);
  assert.deepEqual([tie.near, tie.far, tie.residual], [1, 1, undefined]);
  const skipped = reader.readPair("apart", 1, 0, 0, places, 0);
  assert.equal(skipped.projection, undefined);
  assert.ok(skipped.near >= 0 && skipped.near <= 1 && skipped.far === Infinity);
});

test.each([0, 1])("compound box %i ranks an incumbent that rounded down before a strict cutoff", (a) => {
  const cube = (x: number, y: number): IAutoMovieRigSolid => ({
    kind: "box", id: String(x), material: "stone", halfExtents: { x: 1, y: 1, z: 1 },
    transform: { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const { reader, prove } = atRest([cube(0, 0), cube(2.125, -2.125)], cube(0, 0));
  const poses = Float64Array.of(0, 2.125, 0, 0, 0, 0, 1, 0, -(2 ** -54), 0, 0, 0, 0, 1);
  for (const shift of [0, -(2 ** -54), 2 ** -54]) {
    poses[8] = shift;
    const axis = shift < 0 ? "x" : "y";
    const hit = reader.readPair("apart", a, 1 - a, 0, poses);
    assert.equal(hit.normal[axis], a === 0 ? -1 : 1);
    assert.equal(hit.distance, 0.125 - Math.max(0, shift));
    assert.deepEqual(prove("apart", a, 0.25, poses).spans[0]!.worst!.normal, hit.normal);
  }
});

test.each(["apart", "inside"] as const)("the %s residual brackets the exact diagonal after a second read", (type) => {
  const { reader } = atRest([sphere(0.5)], sphere(type === "apart" ? 0.5 : 2.5));
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1);
  const hit = reader.readPair(type, 0, 1, 0, places);
  places[8] = 0;
  reader.readPair(type, 0, 1, 0, places);
  const residual = hit.residual;
  assert.ok(residual);
  assert.equal(hit.residual, residual);
  // Recover the positive root from sqrt(2) - 1 or 2 - sqrt(2) on a
  // grid finer than either residual. Squaring tests both endpoints exactly.
  const unit = 1n << 120n;
  const square = (low: number): bigint => {
    const value = BigInt(hit.distance * 2 ** 120) + BigInt(low * 2 ** 120);
    const root = type === "apart" ? value + unit : 2n * unit - value;
    return root * root;
  };
  assert.ok(square(type === "apart" ? residual.near : residual.far) < 2n * unit * unit);
  assert.ok(square(type === "apart" ? residual.far : residual.near) > 2n * unit * unit);
  assert.equal(residual.far, AutoMovieGeometryMath.adjacentFloat64(residual.near, true));
});

test.each([
  [0, 1, 0, 1, -0.5, -1],
  [large, 1, -large, 1, -0.5, -1],
  [large, 1, -large, 1.5, 0, -1],
  [1, halfStep, 0, 1.5, -halfStep, 1],
  [1, halfStep, 0, 1.5 + Number.EPSILON, halfStep, 1],
] as const)("a spherical wall keeps both capsule offsets at height %d, half-length %d, shift %d and radius %d", (y, half, shift, wall, distance, side) => {
  const { reader, prove } = atRest([rod(y, half)], sphere(wall));
  for (const turn of [false, true]) {
    // The second rotation cycles X to Y, Y to Z and Z to X.
    const places = Float64Array.from([
      ...(turn ? [0, 0, shift, 0.5, 0.5, 0.5, 0.5] : [0, shift, 0, 0, 0, 0, 1]),
      0, 0, 0, 0, 0, 0, 1,
    ]);
    const axis = turn ? "z" : "y";
    const hit = reader.readPair("inside", 0, 1, 0, places);
    assert.ok(hit.exact);
    assert.equal(hit.distance, distance);
    assert.equal(hit.normal[axis], side);
    assert.equal(hit.pointA[axis], side * 1.5);
    assert.equal(hit.pointB[axis], side * wall);
    const answer = prove("inside", 0, 0, places);
    if (distance >= 0) {
      assert.equal(answer.type, "clear");
      assert.ok(answer.least <= distance && answer.least >= -1e-20);
      continue;
    }
    assert.equal(answer.type, "below");
    assert.equal(answer.least, distance);
    const breach = answer.spans[0]!.worst!;
    assert.equal(breach.at[0], 0);
    assert.equal(breach.distance, distance);
    assert.deepEqual(breach.normal, hit.normal);
    assert.deepEqual(breach.pointA, hit.pointA);
    assert.deepEqual(breach.pointB, hit.pointB);
  }
});

function plate(points: number[], x: number = 0): IAutoMovieRigSolid {
  return {
    kind: "mesh", id: "plate", material: "stone", closed: false,
    transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    positions: Float64Array.from(points),
    indices: Uint32Array.from({ length: points.length / 3 }, (_, i) => i),
  };
}

function checkSurface(
  first: IAutoMovieRigSolid, second: IAutoMovieRigSolid, places: Float64Array,
  distance: number, gap: number, axis: "x" | "y" | "z", coordinate: number,
  upper: number = distance,
): void {
  const { bodies, prove } = atRest([first], second);
  const read = AutoMoviePhysicsClearance.prepare({
    bodies, pairs: [0, 1].map((a) => ({ type: "apart", a, b: 1 - a, gap })),
  });
  for (const limit of [undefined, 0]) {
    const result = read(places, limit);
    assert.ok(result.success);
    for (const [a, hit] of result.value.entries()) {
      assert.ok(hit.exact);
      assert.equal(hit.distance, distance);
      assert.equal((a === 0 ? hit.pointB : hit.pointA)[axis], coordinate);
      const proof = prove("apart", a, gap, places);
      assert.equal(proof.type, "below");
      const breach = proof.spans[0]!.worst!;
      // The proof records the upper endpoint, the reader the nearest value.
      assert.equal(breach.distance, upper);
      assert.deepEqual(breach.pointA, hit.pointA);
      assert.deepEqual(breach.pointB, hit.pointB);
      assert.deepEqual(breach.normal, hit.normal);
    }
  }
}

test.each([false, true])("mesh translation preserves the first face with a second face %s", (extra) => {
  const points = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  if (extra) points.push(0, 0, 10, 4, 0, 10, 0, 1, 10);
  for (const x of [0, large]) {
    const places = Float64Array.of(0.25, 0.25, 0.25, 0, 0, 0, 1, -x, 0, 0, 0, 0, 0, 1);
    checkSurface(sphere(0.5), plate(points, x), places, -0.25, 0, "z", 0);
  }
});

test("a placed sphere keeps a sub-ulp centre shift across an open face", (): void => {
  const delta = Number.EPSILON / 4;
  for (const centre of [0, 1]) {
    const x = centre + Number.EPSILON;
    const places = Float64Array.of(halfStep, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    checkSurface(sphere(3 * delta, centre), plate([x, -1, -1, x, 1, -1, x, 0, 1]), places, -delta, 0, "x", x);
  }
});

test("a placed sphere subtracts its radius before rounding the face distance", (): void => {
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const wall = plate([1, -1, -1, 1, 1, -1, 1, 0, 1]);
  checkSurface(sphere(1, large), wall, places, large - 2, large, "x", 1);
  const { reader } = atRest([sphere(1, large)], wall);
  for (const a of [0, 1]) assert.equal(reader.readPair("apart", a, 1 - a, large - 2, places, 0).exact, false);
});

test("a placed sphere reports the small negative gap at a diagonal face", (): void => {
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  // sqrt(2) minus its nearest binary64 value, rounded after subtraction.
  checkSurface(sphere(Math.SQRT2, 1, 1), plate([-1, 1, -1, 1, -1, -1, 0, 0, 1]),
    places, -9.667293313452913e-17, 0, "x", 0, -9.667293313452912e-17);
});

test("a placed capsule keeps its upper support against a triangle", (): void => {
  for (const y of [0, large]) {
    const places = Float64Array.of(0, -y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const h = 1.0625;
    checkSurface(rod(y, 1, 0.125), plate([-1, h, -1, 1, h, -1, 0, h, 1]), places, -0.0625, 0, "y", h);
    const turned = Float64Array.of(0, 0, -y, 0.5, 0.5, 0.5, 0.5, 0, -y, 0, 0.5, 0.5, 0.5, 0.5);
    checkSurface(rod(y, 1, 0.125), plate([-1, h, -1, 1, h, -1, 0, h, 1], y), turned, -0.0625, 0, "z", h);
  }
});

test("a placed capsule keeps its lower support inside a box", (): void => {
  for (const y of [0, large]) for (const wall of [0, -large]) {
    const places = Float64Array.of(0, -y, 0, 0, 0, 0, 1, 0, -wall, 0, 0, 0, 0, 1);
    const { reader, prove } = atRest([rod(y, 1, 0.125)], {
      kind: "box", id: "box", material: "stone", halfExtents: { x: 1, y: 1, z: 1 },
      transform: { position: { x: 0, y: wall, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const hit = reader.readPair("inside", 0, 1, 0, places);
    assert.equal(hit.distance, -0.125);
    assert.equal(Math.abs(hit.pointA.y), 1.125);
    assert.equal(Math.abs(hit.pointB.y), 1);
    const answer = prove("inside", 0, 0, places);
    assert.equal(answer.type, "below");
    assert.deepEqual(answer.spans[0]!.worst!.pointA, hit.pointA);
  }
});

test.each([[1, 0], [50, 70]] as const)("a packed face keeps the perpendicular breach at (%d, %d)", (x, y) => {
  const extent = 1e16;
  const plate: IAutoMovieRigSolid = {
    kind: "mesh", id: "plate", material: "stone", closed: false,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    positions: Float64Array.of(-extent, -extent, 0, extent, -extent, 0, 0, extent, 0),
    indices: Uint32Array.of(0, 1, 2),
  };
  const { reader, prove } = atRest([sphere(1.25)], plate);
  const places = Float64Array.of(x, y, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  for (const a of [0, 1]) {
    const pointA = { x, y, z: a === 0 ? -0.25 : 0 };
    const pointB = { x, y, z: a === 0 ? 0 : -0.25 };
    for (const cutoff of [undefined, 0]) {
      const hit = reader.readPair("apart", a, 1 - a, 0, places, cutoff);
      assert.ok(hit.exact);
      assert.equal(hit.distance, -0.25);
      assert.deepEqual(hit.pointA, pointA);
      assert.deepEqual(hit.pointB, pointB);
      assert.equal(hit.normal.z, a === 0 ? -1 : 1);
    }
    const answer = prove("apart", a, 0, places);
    assert.equal(answer.type, "below");
    assert.equal(answer.least, -0.25);
    const breach = answer.spans[0]!.worst!;
    assert.equal(breach.at[0], 0);
    assert.equal(breach.distance, -0.25);
    assert.deepEqual(breach.pointA, pointA);
    assert.deepEqual(breach.pointB, pointB);
    assert.equal(breach.normal.z, a === 0 ? -1 : 1);
  }
});

test.each(["box", "capsule"] as const)("an interior sphere retains the shifted %s support", (kind) => {
  const box = kind === "box";
  const distance = box ? -0.75 : -0.25;
  for (const shift of [0, large]) {
    const shape: IAutoMovieRigSolid = box ? {
      kind: "box", id: "box", material: "stone", halfExtents: { x: 1, y: 1, z: 1 },
      transform: { position: { x: shift, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    } : rod(shift, 1, 0.125);
    const { reader, prove } = atRest([shape], box ? sphere(0.25, 0.5) : sphere(0.125, 0, 0.5));
    const places = Float64Array.of(box ? -shift : 0, box ? 0 : -shift, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    for (const a of [0, 1]) {
      const hit = reader.readPair("apart", a, 1 - a, 0, places, 0);
      assert.ok(hit.exact);
      assert.equal(hit.distance, distance);
      if (box) {
        assert.equal(hit.pointA.x, a === 0 ? 1 : 0.25);
        assert.equal(hit.pointB.x, a === 0 ? 0.25 : 1);
      } else {
        assert.equal(hit.pointA.y, 0.5);
        assert.equal(hit.pointB.y, 0.5);
      }
      const answer = prove("apart", a, 0, places);
      assert.equal(answer.type, "below");
      // At the origin the two frame turns allow 64 roundings each. Both reaches
      // and the sphere offset total less than 3 m. The shifted projection is exact.
      const rounding = shift === 0 ? 2 * 64 * 3 * Number.EPSILON : 0;
      assert.ok(answer.least <= distance && answer.least >= distance - rounding);
      const breach = answer.spans[0]!.worst!;
      assert.equal(breach.distance, distance);
      assert.deepEqual(breach.pointA, hit.pointA);
      assert.deepEqual(breach.pointB, hit.pointB);
    }
  }
});

test("a spherical wall retains the shifted hull's nonzero mean", (): void => {
  for (const shift of [0, large]) {
    const hull: IAutoMovieRigSolid = {
      kind: "hull", id: "tetrahedron", material: "stone",
      transform: { position: { x: shift, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
    };
    const { reader, prove } = atRest([hull], sphere(1.75));
    const places = Float64Array.of(-shift, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const hit = reader.readPair("inside", 0, 1, 0, places);
    assert.ok(hit.exact);
    assert.equal(hit.distance, -0.25);
    assert.deepEqual(hit.pointA, { x: 2, y: 0, z: 0 });
    assert.deepEqual(hit.pointB, { x: 1.75, y: 0, z: 0 });
    const answer = prove("inside", 0, 0, places);
    assert.equal(answer.type, "below");
    assert.equal(answer.least, -0.25);
    assert.deepEqual(answer.spans[0]!.worst!.pointA, hit.pointA);
  }
});

test("a rotated point stays inside a compound link ball after cancelling its rounded turn", () => {
  const z = 0.6, w = 0.8;
  const position = { x: -0.28, y: -0.96, z: 0 };
  const point: IAutoMovieRigSolid = {
    kind: "hull", id: "tip", material: "stone", points: [{ x: 1, y: 0, z: 0 }],
    transform: { position, rotation: { x: 0, y: 0, z, w } },
  };
  // The exact turn of (1,0,0) is (1-2z²,2zw,0). What survives
  // cancellation here is representable even though each sum rounds to zero.
  const u = 1n << 56n;
  const fixed = (v: number): bigint => BigInt(v * Number(u));
  const x = Number(u * (u + fixed(position.x)) - 2n * fixed(z) * fixed(z)) / Number(u * u);
  const y = Number(u * fixed(position.y) + 2n * fixed(z) * fixed(w)) / Number(u * u);
  const radius = 2 ** -58;
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  for (const solids of [[point, point], [point]]) {
    const { reader, bodies, prove } = atRest(solids, sphere(radius, x, y));
    const ball = bodies.balls;
    assert.ok(ball[3]! >= AutoMovieGeometryMath.hypot(x - ball[0]!, y - ball[1]!, ball[2]!));
    for (const a of [0, 1]) {
      const hit = reader.readPair("apart", a, 1 - a, 0, places);
      assert.equal(hit.distance, -radius);
      assert.deepEqual(reader.readPair("apart", a, 1 - a, 0, places, 0), hit);
      const answer = prove("apart", a, 0, places);
      assert.equal(answer.type, "below");
      assert.equal(answer.least, -radius);
    }
  }
});

test("a shifted hull keeps its lowest point and compound enclosure", (): void => {
  const level: IAutoMovieRigSolid = {
    kind: "terrain", id: "ground", material: "soil",
    ground: {
      kind: "ground", spaceId: "field", surfaceId: "plane", key: "ground",
      boundary: [{ x: -4, z: -4 }, { x: 4, z: -4 }, { x: 4, z: 4 }, { x: -4, z: 4 }],
      holes: [], rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
    },
  };
  for (const shift of [0, large]) {
    const hull: IAutoMovieRigSolid = {
      kind: "hull", id: "hull", material: "stone",
      transform: { position: { x: 0, y: shift, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: [{ x: 0, y: -1, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 }],
    };
    const { reader, prove, bodies } = atRest([hull, sphere(0.125, 0, shift)], level);
    const places = Float64Array.of(0, -shift, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const ball = bodies.balls;
    assert.ok(ball[3]! >= AutoMovieGeometryMath.hypot(ball[0]!, ball[1]! - shift + 1, ball[2]!));
    const hit = reader.readPair("apart", 0, 1, 0, places, 0);
    assert.ok(hit.exact);
    assert.equal(hit.distance, -1);
    assert.deepEqual(hit.pointA, { x: 0, y: -1, z: 0 });
    assert.deepEqual(hit.pointB, { x: 0, y: 0, z: 0 });
    const answer = prove("apart", 0, 0, places);
    assert.equal(answer.type, "below");
    assert.equal(answer.least, -1);
  }
});

test("a sphere gap rounding up to the cutoff admits the first tied contact", (): void => {
  const radius = Number.EPSILON / 8;
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  for (const side of [-1, 1]) {
    for (const row of [[sphere(radius, side)], [sphere(radius, side), sphere(radius, -side)]]) {
      const { bodies } = atRest(row, sphere(radius));
      const read = AutoMoviePhysicsClearance.prepare({
        bodies, pairs: [0, 1].map((a) => ({ type: "apart", a, b: 1 - a, gap: 1 })),
      });
      for (const cutoff of [0, undefined]) {
        const hits = read(places, cutoff);
        assert.ok(hits.success);
        for (const [a, hit] of hits.value.entries()) {
          assert.ok(hit.exact);
          assert.equal(hit.distance, 1);
          assert.equal(hit.normal.x, a === 0 ? -side : side);
        }
      }
    }
  }
});

test("equal rounded capsule margins retain distinct offsets across solids and corners", (): void => {
  const offset = 1 / (1 << 30);
  // Both margins round to -0.5. The longer rod reaches farther since
  // its transverse displacement is twice as large as the shorter one's.
  const longer = rod(large, 1, 0.5, offset);
  const shorter = rod(large, 0.5, 1, -offset / 2);
  for (const row of [[longer, shorter], [shorter, longer]]) {
    const { reader } = atRest(row, sphere(1));
    for (const shift of [0, halfStep / 1024, -halfStep / 1024]) {
      const places = Float64Array.of(0, -large, 0, 0, 0, 0, 1, 0, shift, 0, 0, 0, 0, 1);
      const hit = reader.readPair("inside", 0, 1, 0, places);
      assert.ok(hit.exact);
      assert.equal(hit.distance, -0.5);
      assert.equal(hit.normal.x, offset);
      assert.equal(hit.normal.y, shift < 0 ? 1 : -1);
    }
  }
});

test.each(["box", "capsule"] as const)("mixed placements preserve the %s and sphere witnesses in both orders", (kind) => {
  for (const size of [1, 0.25]) {
    const shape: IAutoMovieRigSolid = kind === "capsule" ? rod(0, 1, size) : {
      kind, id: "box", material: "stone", halfExtents: { x: size, y: 1, z: 1 },
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const { reader, prove } = atRest([shape], sphere(size));
    for (const x of [8, large]) for (const a of [0, 1]) {
      const places = Float64Array.of(x, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
      const distance = x - 2 * size;
      const lower = x === large ? large - 2 : distance;
      const hit = reader.readPair("apart", a, 1 - a, 0, places, x);
      assert.ok(hit.exact);
      assert.equal(hit.distance, distance);
      assert.equal(hit.normal.x, a === 0 ? -1 : 1);
      assert.equal(hit.pointA.x, a === 0 ? x - size : size);
      assert.equal(hit.pointB.x, a === 0 ? size : x - size);
      assert.equal(reader.readPair("apart", a, 1 - a, 0, places, lower).exact, false);
      const answer = prove("apart", a, distance === x ? x + 4 : x, places);
      assert.equal(answer.type, "below");
      // The two reaches total at most 3 m. Each frame allows 64 roundings
      // at that scale plus the translation. At large x the projection is exact.
      const rounding = x === large ? 0 : 2 * 64 * (x + 3) * Number.EPSILON;
      assert.ok(answer.least <= lower && answer.least >= lower - rounding);
      const breach = answer.spans[0]!.worst!;
      assert.equal(breach.distance, distance);
      assert.deepEqual(breach.normal, hit.normal);
      assert.deepEqual(breach.pointA, hit.pointA);
      assert.deepEqual(breach.pointB, hit.pointB);
    }
  }
});

test.each([8, 16])("a wider wall suppresses witnesses on %i rejected spherical walls", (count): void => {
  const { bodies } = atRest([rod(large, 1)], sphere(1));
  const inner = gatherClearanceSolids(bodies, 0)[0]!;
  const wall = gatherClearanceSolids(bodies, 1)[0]!;
  const work = createClearanceWorkspace([inner, wall]);
  const places = Float64Array.of(0, -large, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const found = work.separation.found;
  found.fill(7);
  for (let i = 0; i < count; ++i) {
    places[7] = i / count;
    readSolidDistance("inside", inner, 0, wall, 7, places, Infinity, work, undefined, -0.5);
    assert.equal(work.trial.near, -0.5);
    assert.ok(found.every((n) => n === 7));
  }
  places[7] = 0;
  assert.ok(readSolidDistance("inside", inner, 0, wall, 7, places, Infinity, work));
  assert.equal(work.trial.distance, -0.5);
  assert.equal(work.trial.pointB.y, -1);
  assert.ok(found.some((n) => n !== 7));
});

test("mixed placements order unequal gaps even when both round to the strict cutoff", (): void => {
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const left = rod(0, 1, 0.25, -large);
  for (const radius of [0.125, 0.25, 0.375]) {
    const right = sphere(radius, large);
    for (const row of [[left, right], [right, left]]) {
      const { reader, prove } = atRest(row, sphere(0.125));
      const leftWins = radius < 0.25 || (radius === 0.25 && row[0] === left);
      for (const a of [0, 1]) {
        const hit = reader.readPair("apart", a, 1 - a, 0, places, large);
        assert.ok(hit.exact);
        assert.equal(hit.distance, large);
        assert.equal(hit.normal.x, leftWins === (a === 0) ? 1 : -1);
        assert.equal(hit.pointA.x, (leftWins ? -1 : 1) * (a === 0 ? large : 0.125));
        assert.equal(hit.pointB.x, (leftWins ? -1 : 1) * (a === 0 ? 0.125 : large));
        const answer = prove("apart", a, large + 4, places);
        assert.equal(answer.type, "below");
        assert.equal(answer.least, large - 2);
        assert.deepEqual(answer.spans[0]!.worst!.normal, hit.normal);
      }
    }
  }
});

test("a mixed placement keeps the end of a turned capsule past the enclosing ball check", (): void => {
  // Cycling axes takes (2^54, 1, 0) to (0, 2^54, 1). The capsule
  // ends at world Z = 0.25 and the probe extends back to that end.
  const { reader, prove } = atRest([rod(1, 0.25, 0.125, large), sphere(0.125)], sphere(0.125));
  const places = Float64Array.of(0, -large, -1, 0.5, 0.5, 0.5, 0.5, 0, 0, 0.375, 0, 0, 0, 1);
  for (const a of [0, 1]) {
    const hit = reader.readPair("apart", a, 1 - a, 0, places, 0);
    assert.ok(hit.exact);
    assert.equal(hit.distance, -0.125);
    assert.equal(hit.normal.z, a === 0 ? 1 : -1);
    assert.equal(hit.pointA.z, a === 0 ? 0.375 : 0.25);
    assert.equal(hit.pointB.z, a === 0 ? 0.25 : 0.375);
    const answer = prove("apart", a, 0, places);
    assert.equal(answer.type, "below");
    assert.equal(answer.spans[0]!.worst!.distance, hit.distance);
  }
});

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
  // Count the actual projections. The wall is shared across all eight
  // corners, so fetching it once does not count the individual tests.
  const shape = wall.solid;
  assert.ok(shape.kind === "box");
  const oncePerCorner: IClearanceConvex = { ...wall, solid: {
    ...shape, get halfExtents() {
      ++corners;
      return shape.halfExtents;
    },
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
