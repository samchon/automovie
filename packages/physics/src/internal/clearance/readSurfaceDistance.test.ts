import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceSurfaceCache } from "./IClearanceSurfaceCache";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { createClearanceReadout } from "./createClearanceReadout";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { cylinderSides } from "./cylinderSides";
import { cylinderSpread } from "./cylinderSpread";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { originalMeshCorners } from "./originalMeshCorners";
import { packSurface } from "./packSurface";
import { packTriangle } from "./packTriangle";
import { planCylinder } from "./planCylinder";
import { prepareClearanceGrounds } from "./prepareClearanceGrounds";
import { prepareClearancePart } from "./prepareClearancePart";
import { proveClearance } from "./proveClearance";
import { readGroundDistance } from "./readGroundDistance";
import { readSurfaceDistance } from "./readSurfaceDistance";

const TRIANGLE_SOLID = {
  kind: "sphere",
  id: "facet",
  material: "",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  radius: 0,
} as const;

function closedCylinder(radius: number, halfHeight: number, sides: number): IAutoMovieRigSolidMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= 1; ++row) {
    const y: number = row === 0 ? -halfHeight : halfHeight;
    for (let col: number = 0; col < sides; ++col) {
      const angle: number = (2 * Math.PI * col) / sides;
      positions.push(radius * AutoMovieGeometryMath.cos(angle), y, radius * AutoMovieGeometryMath.sin(angle));
    }
  }
  const bottomCenter: number = 2 * sides;
  const topCenter: number = bottomCenter + 1;
  positions.push(0, -halfHeight, 0, 0, halfHeight, 0);
  for (let col: number = 0; col < sides; ++col) {
    const next: number = (col + 1) % sides;
    const b0: number = col;
    const b1: number = next;
    const t0: number = sides + col;
    const t1: number = sides + next;
    indices.push(b0, t0, b1, b1, t0, t1);
    indices.push(bottomCenter, b0, b1);
    indices.push(topCenter, t1, t0);
  }
  return {
    kind: "mesh",
    id: "cylinder",
    material: "skin",
    closed: true,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
  };
}

/** Closed unit box spanning x in [-0.5, 0.5], y in [-0.5, 0.5], z in [-1, 0] with outward winding. */
function closedUnitBoxTopAtZero(): IAutoMovieRigSolidMesh {
  const positions: Float64Array = Float64Array.of(
    -0.5, -0.5, -1,
    0.5, -0.5, -1,
    0.5, 0.5, -1,
    -0.5, 0.5, -1,
    -0.5, -0.5, 0,
    0.5, -0.5, 0,
    0.5, 0.5, 0,
    -0.5, 0.5, 0,
  );
  const indices: Uint32Array = Uint32Array.of(
    // z = 0 (+Z)
    4, 5, 6, 4, 6, 7,
    // z = -1 (-Z)
    0, 2, 1, 0, 3, 2,
    // x = 0.5 (+X)
    1, 2, 6, 1, 6, 5,
    // x = -0.5 (-X)
    0, 4, 7, 0, 7, 3,
    // y = 0.5 (+Y)
    3, 7, 6, 3, 6, 2,
    // y = -0.5 (-Y)
    0, 1, 5, 0, 5, 4,
  );
  return {
    kind: "mesh",
    id: "unitBox",
    material: "stone",
    closed: true,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    positions,
    indices,
  };
}

/** Exercise the prepared, one-shot and static proof consumers with the same placements. */
function surfaceQuery(
  inner: IAutoMovieRigSolid[],
  wall: IAutoMovieRigSolid,
  slack: number,
  places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
) {
  const preparation = AutoMoviePhysicsClearancePreparing.prepare({
    links: [inner, [wall]].map((solids) => ({ parent: -1, line: null, solids })),
  });
  assert.ok(preparation.success);
  const bodies = preparation.value;
  // Every question on these solids shares the shapes and buffers of one factory.
  const again = AutoMoviePhysicsClearanceProof.prepare()(bodies);
  return (
    type: "apart" | "inside", gap: number, expected: number, verdict: AutoMoviePhysicsClearanceProof.IAnswer["type"],
    least = expected,
    worst = expected,
    // Metres that the proof may stay below `least` where a gap was read with rounding.
    rounding = 0,
  ): readonly AutoMoviePhysicsClearanceReading.IReading[] => {
    const pairs = (type === "apart" ? [0, 1] : [0]).map((a) => ({ type, gap, a, b: 1 - a }));
    const read = AutoMoviePhysicsClearance.prepare({ bodies, pairs });
    const asked: AutoMoviePhysicsClearanceProof.IAsked = {
      pairs, domain: [{ from: 0, to: 0 }], resolution: Float64Array.of(0.5),
      slack, most: 1, until: "whole", place: (_, out) => out.set(places), vary: (_, __, out) => out.fill(0),
    };
    const proof = AutoMoviePhysicsClearanceProof.prove({ bodies, ...asked });
    assert.ok(proof.success);
    for (let i = 0; i < 2; ++i) assert.deepEqual(again(asked), proof);
    const unlimited = read(places);
    assert.ok(unlimited.success);
    for (const near of [undefined, 0]) {
      const result: ReturnType<typeof read> = near === undefined ? unlimited : read(places, near);
      assert.ok(result.success);
      assert.deepEqual(result, AutoMoviePhysicsClearanceReading.read({
        bodies, pairs, places, ...(near !== undefined && { near }),
      }));
      for (const [index, hit] of result.value.entries()) {
        const answer: AutoMoviePhysicsClearanceProof.IAnswer = proof.value[index]!;
        assert.ok(hit);
        assert.equal(answer.type, verdict);
        if (near === 0 && expected >= gap && verdict !== "undecided" && verdict !== "below") {
          assert.equal(hit.exact, false);
          assert.ok(hit.distance >= gap && hit.distance <= expected);
          continue;
        }
        assert.ok(hit.exact);
        assert.equal(hit.distance, expected);
        if (verdict === "below") {
          assert.ok(answer.least <= least && answer.least >= least - rounding, `${answer.least} for ${least}`);
          const breach = answer.spans[0]!.worst!;
          assert.equal(breach.distance, worst);
          assert.deepEqual(breach.pointA, hit.pointA);
          assert.deepEqual(breach.pointB, hit.pointB);
          assert.deepEqual(breach.normal, hit.normal);
        }
        // A strict cutoff can force an exact projection. It may only
        // tighten the interval, keeping the full witness and distance.
        const { near: low, far: high, ...reading } = hit;
        const { near: floor, far: ceiling, ...reference } = unlimited.value[index]!;
        assert.deepEqual(reading, reference);
        assert.ok(floor <= low && low <= expected && expected <= high && high <= ceiling);
      }
    }
    return unlimited.value;
  };
}

const step = 2 ** -56;
const unitBox = {
  kind: "box", id: "box", material: "stone", transform: TRIANGLE_SOLID.transform,
  halfExtents: { x: 1, y: 1, z: 1 },
} as const;
const unitRod = {
  kind: "capsule", id: "rod", material: "stone", transform: TRIANGLE_SOLID.transform,
  radius: 1, halfLength: 1,
} as const;

const rod = { ...unitRod, radius: 0.125 };
const flat = {
  ...closedUnitBoxTopAtZero(), closed: false, indices: Uint32Array.of(0, 1, 2),
  positions: Float64Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 1),
};
const cube = {
  ...unitBox, kind: "hull",
  points: Array.from({ length: 8 }, (_, i) => ({ x: i & 1 ? 1 : -1, y: i & 2 ? 1 : -1, z: i & 4 ? 1 : -1 })),
} as const;
const drum = { ...unitRod, kind: "cylinder" } as const;

function turnedSheet(x: number): IAutoMovieRigSolidMesh {
  return {
    ...flat, positions: Float64Array.of(x, 0, -2, x, 0, 2, x, 16, 0),
    transform: {
      position: x ? { x: -0.28 * x, y: -0.96 * x, z: 0 } : { x: 0.48, y: 0.96, z: 0 },
      rotation: { x: 0, y: 0, z: 0.6, w: 0.8 },
    },
  };
}

test.each([1, 2, 3])("the original turned edge touches a hull of %i points", (count) => {
  const tip = { ...cube, points: [
    { x: 0.48, y: 0.96, z: 0 }, { x: 0.48, y: 0.96, z: 1 }, { x: 1, y: 0.96, z: 0 },
  ].slice(0, count) };
  for (const x of [0, 2 ** 54]) {
    const query = surfaceQuery([tip], turnedSheet(x), 1e-8);
    const hits = query("apart", 0.25, 0, "below");
    for (const hit of hits) {
      assert.equal(hit.near, 0);
      assert.equal(hit.far, 0);
      // Every shared point belongs to the original vertical edge,
      // including when the segment leaves the contact point nonunique.
      for (const point of [hit.pointA, hit.pointB]) {
        assert.equal(point.x, 0.48);
        assert.equal(point.y, 0.96);
        assert.ok(point.z >= 0 && point.z <= (count === 1 ? 0 : 1));
      }
      assert.deepEqual(hit.pointA, hit.pointB);
    }
    query("apart", 0, 0, "untested");
  }
});

test.each([8, 16])("only one set of original corners for %d repeated segment reads", (count) => {
  const segment = { ...cube, points: [{ x: 0.48, y: 0.96, z: 0 }, { x: 0.48, y: 0.96, z: 1 }] };
  const sheet = turnedSheet(2 ** 54);
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [segment, sheet].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const a = gatherClearanceSolids(prepared.value, 0)[0]!;
  const b = gatherClearanceSolids(prepared.value, 1)[0]!;
  assert.ok(a.type === "convex" && b.type === "surface");
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const retained = createClearanceWorkspace([a, b]);
  poses[0] = 2 ** 18;
  assert.equal(readSurfaceDistance("apart", a, 0, b, 7, poses, 0.25, retained, createClearanceReadout()), false);
  assert.equal(retained.surfaceTriangles.size, 0);
  poses[0] = 0;
  for (const shared of [false, true]) {
    const sources = new Set<Float64Array>();
    for (let i = 0; i < count; ++i) {
      const work: IClearanceWorkspace = shared ? retained : createClearanceWorkspace([a, b]);
      const out = createClearanceReadout();
      assert.ok(readSurfaceDistance("apart", a, 0, b, 7, poses, 0.25, work, out));
      assert.equal(out.distance, 0);
      const cache: IClearanceSurfaceCache = work.surfaceTriangles.get(b.tree)!;
      assert.equal(cache.filledCount, 1);
      const source = cache.entries[0]!.source!;
      assert.deepEqual(source, sheet.positions);
      sources.add(source);
    }
    assert.equal(sources.size, shared ? 1 : count);
  }
});

test("a reordered turned face blocks an opening throughout the interval", () => {
  const x = 2 ** 54;
  const sheet = {
    ...turnedSheet(x),
    positions: Float64Array.from([7, 6, 5, 4, 3, 2, 1, 0].flatMap((i) => {
      const z = i * 4096;
      return [x, 0, z - 2, x, 0, z + 2, x, 16, z];
    })),
    indices: Uint32Array.from({ length: 24 }, (_, i) => i),
  };
  const segment = { ...cube, points: [{ x: 0.48, y: 0.96, z: 0 }, { x: 0.48, y: 0.96, z: 1 }] };
  const links = [segment, sheet].map((solid) => ({ parent: -1, line: null, solids: [solid] }));
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const initial = select({ links });
  const repeated = select({ links });
  assert.ok(initial.success && repeated.success);
  const wall = gatherClearanceSolids(repeated.value, 1)[0]!;
  assert.ok(wall.type === "surface");
  assert.equal(wall.tree, initial.value.trees[1]![0]);
  assert.ok(wall.tree.source!.indexOf(21) >= 0 && wall.tree.source!.indexOf(21) < 4);
  const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
    ask: AutoMoviePhysicsClearanceProof.prepare()(repeated.value),
    pairs: [{ a: 0, b: 1 }, { a: 1, b: 0 }],
    domain: { from: 0, to: 1 }, gap: 0.25, slacks: [1e-8], resolution: 0.5,
    place: (_, out) => out.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]),
    vary: (_, __, out) => out.fill(0),
  });
  assert.deepEqual(pieces.undecided, []);
  assert.deepEqual(pieces.blocked.map((p) => [p.pair, p.start, p.end, p.worst.distance]),
    [[0, 0, 1, 0], [1, 0, 1, 0]]);
  for (const piece of pieces.blocked) assert.ok(piece.gapUpperBound >= 0 && piece.gapUpperBound < 0.25);
});

test.each([-32, 0])("the original turned edge clears a finite level face starting at z = %d", (start) => {
  const ground = {
    kind: "terrain", id: "ground", material: "earth",
    ground: {
      boundary: [{ x: -32, z: start }, { x: 32, z: start }, { x: 32, z: 32 }, { x: -32, z: 32 }],
      holes: [], rule: { kind: "plane", originHeight: 0.5, slopeX: 0, slopeZ: 0 },
    },
  } as unknown as IAutoMovieRigSolid;
  for (const x of [0, 2 ** 54]) {
    const query = surfaceQuery([turnedSheet(x)], ground, 1e-8);
    const distance = 0.96 - 0.5;
    const hits = query("apart", 0.25, distance, "clear");
    const z = start < 0 ? -2 : 2;
    for (const [i, hit] of hits.entries()) {
      assert.deepEqual([hit.near, hit.far], [distance, distance]);
      assert.deepEqual(i === 0 ? hit.pointA : hit.pointB, { x: 0.48, y: 0.96, z });
      assert.deepEqual(i === 0 ? hit.pointB : hit.pointA, { x: 0.48, y: 0.5, z });
      assert.equal(hit.normal.y, i === 0 ? -1 : 1);
    }
    query("apart", 0.5, distance, "below");
  }
});

test.each([8, 16])("only the lowest of %d turned faces needs its original coordinates over ground", (count) => {
  const x = 2 ** 54;
  let reads = 0;
  const positions = Float64Array.from(Array.from({ length: count }, (_, i) => {
    const y = (count - i - 1) * 4096;
    return [x, y, -2, x, y, 2, x, y + 16, 0];
  }).flat());
  const sheet = {
    ...turnedSheet(x),
    indices: Uint32Array.from({ length: 3 * count }, (_, i) => i),
    positions: new Proxy(positions, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    }),
  };
  const ground = {
    kind: "terrain", id: "floor", material: "ground",
    ground: {
      boundary: [{ x: -32, z: 0 }, { x: 32, z: 0 }, { x: 32, z: 32 }, { x: -32, z: 32 }],
      holes: [], rule: { kind: "plane", originHeight: 0.5, slopeX: 0, slopeZ: 0 },
    },
  } as unknown as IAutoMovieRigSolid;
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [sheet, ground].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const a = gatherClearanceSolids(prepared.value, 0)[0]!;
  const b = gatherClearanceSolids(prepared.value, 1)[0]!;
  assert.ok(a.type === "surface" && b.type === "ground");
  const work = createClearanceWorkspace([a, b]);
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const { tree, ...core } = a.corners;
  assert.ok(tree);
  for (const rise of [0, 1024, 0]) {
    poses[1] = rise;
    reads = 0;
    const hit = createClearanceReadout();
    const found = readGroundDistance(a.corners, 0, 0, b, poses, 0.5, work, hit);
    assert.equal(found, rise === 0);
    if (!found) {
      assert.equal(reads, 0);
      continue;
    }
    assert.ok(reads > 0 && reads <= 9);
    assert.equal(hit.distance, 0.96 - 0.5);
    assert.equal(hit.pointB.z, 2);
    reads = 0;
    const all = { ...core, source: originalMeshCorners(tree, 0, count) };
    const reference = createClearanceReadout();
    assert.ok(readGroundDistance(all, 0, 0, b, poses, 0.5, work, reference));
    assert.deepEqual(hit, reference);
    assert.equal(reads, 9 * count);
  }

  // Keep the same indexed mesh through the public preparation, both proof
  // routes and the opening refinement. Only the second tied foot is on the face.
  const links = [sheet, ground].map((solid) => ({ parent: -1, line: null, solids: [solid] }));
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const original = select({ links });
  assert.ok(original.success);
  const ask = AutoMoviePhysicsClearanceProof.prepare()(original.value);
  const pairs = [{ a: 0, b: 1 }, { a: 1, b: 0 }];
  for (const gap of [0.5, 0.25, 0.5]) {
    reads = 0;
    const retained = select({ links });
    assert.ok(retained.success);
    assert.equal(retained.value.trees[0]![0], original.value.trees[0]![0]);
    assert.equal(reads, 0);
    let posesRead = 0;
    const request: AutoMoviePhysicsClearanceProof.IOpeningPiecesProps = {
      ask, pairs, gap, domain: { from: 0, to: 1 }, resolution: 0.5, slacks: [1e-8],
      place: (_, out) => {
        ++posesRead;
        out.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
      },
      vary: (_, __, out) => out.fill(0),
    };
    const opening = AutoMoviePhysicsClearanceProof.proveOpeningPieces(request);
    assert.deepEqual(opening.undecided, []);
    assert.ok(posesRead > 0);
    assert.ok(reads <= posesRead * pairs.length * 9);
    if (gap === 0.5) {
      assert.ok(reads > 0);
      assert.deepEqual(opening.blocked.map((p) => [p.pair, p.start, p.end, p.worst.distance]),
        [[0, 0, 1, 0.96 - 0.5], [1, 0, 1, 0.96 - 0.5]]);
      for (const piece of opening.blocked) {
        assert.ok(piece.gapUpperBound >= 0.96 - 0.5 && piece.gapUpperBound < gap);
        assert.equal(piece.worst.pointA.z, 2);
        assert.equal(piece.worst.pointB.z, 2);
      }
    } else {
      assert.deepEqual(opening.blocked, []);
      assert.ok(opening.minimumLowerBound >= gap && opening.minimumLowerBound <= 0.96 - 0.5);
    }
    const warmPoses = posesRead;
    posesRead = 0;
    const cold = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ...request, ask: (question) => AutoMoviePhysicsClearanceProof.prove({ ...question, bodies: prepared.value }),
    });
    assert.equal(posesRead, warmPoses);
    assert.deepEqual(opening, cold);
  }
});

test.each([false, true])("retained sphere projections order overlapping residuals after another read (%s)", (reverse) => {
  const d = 2 ** -54;
  const links = [[0, 0], [d, d / 2], [0, d]].map(([x, y]) => ({
    parent: -1, line: null, solids: [{ ...TRIANGLE_SOLID, radius: 0.5, material: "stone",
      transform: { ...flat.transform, position: { x: x!, y: y!, z: 0 } } }],
  }));
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
  assert.ok(prepared.success);
  const pairs = [1, 2].map((b) => ({ a: reverse ? b : 0, b: reverse ? 0 : b, gap: 2, type: "apart" as const }));
  const read = AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs });
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 1);
  const hits = read(poses);
  assert.ok(hits.success);
  const direct = AutoMoviePhysicsClearanceReading.read({ bodies: prepared.value, pairs, places: poses });
  assert.ok(direct.success);
  const order = read(poses, 0, [1, 0, 1]);
  assert.ok(order.success);
  poses[7] = 3;
  assert.ok(read(poses).success);
  assert.deepEqual(direct, hits);
  assert.deepEqual(order.value, [hits.value[1], hits.value[0], hits.value[1]]);
  const [a, b] = hits.value;
  assert.ok(a?.projection && b?.projection);
  assert.deepEqual([a.distance, b.distance], [1, 1]);
  assert.deepEqual([a.residual?.near, b.residual?.far], [d, d]);
  assert.equal(a.residual?.far, d + 2 ** -106);
  assert.equal(b.residual?.near, d);
  assert.equal(AutoMovieGeometrySeparationOperations.compareSeparationGaps(b.projection, a.projection), -1);
  assert.equal(AutoMovieGeometrySeparationOperations.compareSeparationGaps(a.projection, b.projection), 1);
  assert.equal(AutoMovieGeometrySeparationOperations.compareSeparationGaps(order.value[0]!.projection!, order.value[2]!.projection!), 0);
  assert.equal(AutoMovieGeometrySeparationOperations.compareSeparationGaps(direct.value[1]!.projection!, direct.value[0]!.projection!), -1);
  assert.equal(JSON.stringify(hits.value), JSON.stringify(hits.value.map((hit) => ({ ...hit }))));
});

test.each([false, true])("keeps the original hull point against a turned mesh (%s)", (turned) => {
  const far = 2 ** 54;
  const poses = Float64Array.of(-far, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const halfTurn = { x: 1, y: 0, z: 0, w: 0 };
  const transform = turned ? { ...flat.transform, rotation: halfTurn } : flat.transform;
  const face = { ...flat, transform, positions: Float64Array.of(1, -2, -2, 1, 2, -2, 1, 0, 2) };
  for (const rotated of [false, true]) {
    const point = {
      ...cube, points: [{ x: 1, y: 0, z: 0 }],
      transform: { position: { x: far, y: 0, z: 0 }, rotation: rotated ? halfTurn : flat.transform.rotation },
    };
    surfaceQuery([point], face, 1e-12, poses)("apart", 0.5, 0, "below");
    const shell = { ...closedUnitBoxTopAtZero(), transform };
    // Keep the test point at the middle depth of the shell in world space.
    const z = turned === rotated ? -0.5 : 0.5;
    const inside = { ...point, points: [{ x: 0.25, y: 0, z }] };
    surfaceQuery([inside], shell, 1e-12, poses)("apart", 0.5, -0.25, "below");
    const outside = { ...point, points: [{ x: 0.75, y: 0, z }] };
    surfaceQuery([outside], shell, 1e-12, poses)("apart", 0.5, 0.25, "below");
  }
});

test.each([8, 16])("screens distant meshes and places the hull once for each of %i close queries", (count) => {
  const rotation = { x: 1, y: 0, z: 0, w: 0 };
  const transform = { ...flat.transform, rotation };
  const far = 2 ** 54;
  const tip = { ...cube, points: [{ x: 0.75, y: 0, z: 0.5 }],
    transform: { position: { x: far, y: 0, z: 0 }, rotation } };
  const shell = { ...closedUnitBoxTopAtZero(), transform };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [tip, shell].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const inner = gatherClearanceSolids(prepared.value, 0)[0]!;
  const wall = gatherClearanceSolids(prepared.value, 1)[0]!;
  assert.ok(inner.type === "convex" && wall.type === "surface");
  const original = inner.corners;
  let reads = 0;
  const observed = { ...inner, corners: { ...original, get source() { ++reads; return original.source!; } } };
  const work = createClearanceWorkspace([inner, wall]);
  // The half-turn maps the shell to z in [0, 1]. Centre it on the point at -0.5.
  const poses = Float64Array.of(-far, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1);
  for (const threshold of [0.5, Infinity]) {
    reads = 0;
    for (let i = 0; i < 2 * count; ++i) {
      const distant = i % 2 === 0;
      poses[7] = distant ? 2 ** 14 : 0;
      const hit = readSurfaceDistance("apart", observed, 0, wall, 7, poses, threshold, work, work.trial);
      assert.equal(hit, !distant || threshold === Infinity);
      if (hit) assert.equal(work.trial.distance, distant ? 2 ** 14 - 1.25 : 0.25);
    }
    // At close range the rounded point is inside. Exact parity and the
    // triangle projection must share the placement of the original point.
    assert.equal(reads, threshold === Infinity ? 2 * count : count);
  }
});

test.each([unitBox, cube])("both turns preserve the $kind plane through apart and inside proofs", (solid) => {
  for (const [z, w] of [[0.6, 0.8], [0.8, 0.6]] as const) for (const x of [-0.75, 0.5, 0.75]) {
    const rotation = { x: 0, y: 0, z, w };
    const wall = { ...solid, transform: { ...solid.transform, rotation } };
    const ball = { ...TRIANGLE_SOLID, radius: step, material: "stone",
      transform: { ...TRIANGLE_SOLID.transform, position: { x, y: 1, z: 0 } } };
    for (const shifted of [false, true]) {
      const poses = Float64Array.of(0, 0, 0, 0, 0, z, w, 0, 0, 0, 0, 0, shifted ? z : 0, shifted ? w : 1);
      const outer = shifted ? solid : wall;
      const ask = surfaceQuery([ball], outer, 1e-20, poses);
      const [inside] = ask("inside", 0, -step, "below");
      const [apart, reverse] = ask("apart", 0, -step, "below");
      assert.ok(inside && apart && reverse);
      assert.deepEqual(apart.pointB, reverse.pointA);
      assert.deepEqual(apart.pointA, reverse.pointB);
      assert.deepEqual(inside.pointB, apart.pointB);
      // The two turns place the upper face along (-24, ±7, 0) / 25
      // up to the rounding of the supplied quaternion components.
      for (const [row, sign] of [[inside, 1], [apart, -1], [reverse, 1]] as const) {
        assert.ok(Math.abs(row.normal.x + sign * 0.96) <= Number.EPSILON);
        assert.ok(Math.abs(row.normal.y - sign * (z < w ? 0.28 : -0.28)) <= Number.EPSILON);
        assert.equal(Math.abs(row.normal.z), 0);
      }
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [ball, outer].map((shape) => ({ parent: -1, line: null, solids: [shape] })),
      });
      assert.ok(prepared.success);
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask: AutoMoviePhysicsClearanceProof.prepare()(prepared.value), pairs: [{ a: 0, b: 1 }, { a: 1, b: 0 }],
        domain: { from: 0, to: 1 }, resolution: 0.5, gap: 0, slacks: [1e-20], most: () => 8,
        place: (_, out) => out.set(poses), vary: (_, __, out) => out.fill(0),
      });
      assert.deepEqual(pieces.undecided, []);
      assert.deepEqual(pieces.blocked.map((piece) => piece.worst.distance), [-step, -step]);
    }
  }
});

test.each([8, 16])("two turned meshes keep both bounds over %i selections, edits and undo", (count) => {
  // The cyclic rotations take the z=0 face to x=0 or y=0 exactly.
  const mesh = closedUnitBoxTopAtZero();
  let turns = 0;
  const walls = [0.5, -0.5].map((v) => ({
    ...mesh,
    transform: {
      position: mesh.transform.position,
      get rotation() {
        ++turns;
        return { x: v, y: v, z: v, w: 0.5 };
      },
    },
  }));
  const ball = { ...TRIANGLE_SOLID, radius: 0.5, material: "stone",
    transform: { ...TRIANGLE_SOLID.transform, position: { x: step, y: -step, z: 0 } } };
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const factory = AutoMoviePhysicsClearanceProof.prepare();
  const retained = new Set<Float64Array>(), rebuilt = new Set<Float64Array>();
  let warm = 0, cold = 0;
  const pairs = [{ type: "apart", a: 0, b: 1, gap: 0.625 }, { type: "apart", a: 1, b: 0, gap: 0.625 }] as const;
  for (let i = 0; i < count; ++i) {
    const axis = i % 2;
    const links = [ball, walls[axis]!].map((solid) => ({ parent: -1, line: null, solids: [solid] }));
    const before = turns;
    const shared = select({ links });
    const reads = turns - before;
    if (i >= 2) assert.equal(reads, 0);
    warm += reads;
    const fresh = AutoMoviePhysicsClearancePreparing.prepare({ links });
    cold += turns - before - reads;
    assert.ok(shared.success && fresh.success);
    retained.add(shared.value.trees[1]![0]!);
    rebuilt.add(fresh.value.trees[1]![0]!);
    const places = Float64Array.of(1 - axis, axis, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const read = AutoMoviePhysicsClearance.prepare({ bodies: shared.value, pairs })(places);
    assert.deepEqual(read, AutoMoviePhysicsClearanceReading.read({ bodies: fresh.value, pairs, places }));
    assert.ok(read.success);
    const low = axis ? 0.5 - 2 ** -54 : 0.5;
    const high = axis ? 0.5 : 0.5 + 2 ** -53;
    const residual = axis ? -step : step;
    for (const hit of read.value) {
      assert.deepEqual([hit.near, hit.distance, hit.far], [low, 0.5, high]);
      assert.deepEqual(hit.residual, { near: residual, far: residual });
    }
    const proof = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask: factory(shared.value), pairs, gap: 0.625, domain: { from: 0, to: 1 }, slacks: [0.001],
      resolution: 1, place: (_, out) => out.set(places), vary: (_, __, out) => out.fill(0),
    });
    assert.deepEqual(proof.blocked.map(({ gapUpperBound }) => gapUpperBound), [high, high]);
    assert.deepEqual(proof.undecided, []);
  }
  assert.ok(warm > 0);
  assert.equal(cold, warm * (count / 2));
  assert.equal(retained.size, 2);
  assert.equal(rebuilt.size, count);
});

test.each([8, 16])("a turned hull retains its original points over %i exact contacts, edits and undo", (count) => {
  const ball = { ...TRIANGLE_SOLID, material: "stone", radius: step,
    transform: { ...TRIANGLE_SOLID.transform, position: { x: 0.75, y: 1, z: 0 } } };
  const walls = [[0.6, 0.8], [0.8, 0.6]].map(([z, w]) => ({
    ...cube, transform: { ...cube.transform, rotation: { x: 0, y: 0, z: z!, w: w! } },
  }));
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const factory = AutoMoviePhysicsClearanceProof.prepare();
  const pairs = Array.from({ length: count }, (_, i) =>
    ({ type: "apart", a: i % 2, b: 1 - i % 2, gap: 0 } as const));
  const retained = new Set<Float64Array>();
  const fresh = new Set<Float64Array>();
  for (const index of [0, 0, 1, 0, 1]) {
    const wall = walls[index]!;
    const { z, w } = wall.transform.rotation;
    const links = [ball, wall].map((s) => ({ parent: -1, line: null, solids: [s] }));
    const shared = select({ links });
    const cold = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(shared.success && cold.success);
    assert.deepEqual(shared, cold);
    const source = shared.value.cores[1]![0]!.source!;
    assert.equal(source.byteLength, 8 * 3 * Float64Array.BYTES_PER_ELEMENT);
    retained.add(source);
    fresh.add(cold.value.cores[1]![0]!.source!);
    const places = Float64Array.of(0, 0, 0, 0, 0, z, w, 0, 0, 0, 0, 0, 0, 1);
    const read = AutoMoviePhysicsClearance.prepare({ bodies: shared.value, pairs });
    const ask = factory(shared.value);
    for (const most of [1, 0, 1]) {
      const result = read(places, 0);
      assert.deepEqual(result, AutoMoviePhysicsClearanceReading.read({ bodies: cold.value, pairs, places, near: 0 }));
      assert.ok(result.success && result.value.every((hit) => hit.exact && hit.distance === -step));
      let poses = 0;
      const input: AutoMoviePhysicsClearanceProof.IAsked = {
        pairs, domain: [{ from: 0, to: 0 }], until: "whole", most, slack: 1e-20,
        resolution: Float64Array.of(0.5), vary: (_, __, out) => out.fill(0),
        place: (_, out) => { ++poses; out.set(places); },
      };
      const answer = ask(input);
      assert.equal(poses, most);
      assert.deepEqual(answer, AutoMoviePhysicsClearanceProof.prove({ bodies: cold.value, ...input }));
      assert.equal(poses, 2 * most);
      assert.ok(answer.success);
      for (const row of answer.value) {
        assert.equal(row.type, most ? "below" : "undecided");
        assert.equal(row.least, most ? -step : -Infinity);
        if (most) assert.deepEqual(row.spans[0]!.worst!.pointA, result.value[row.pair]!.pointA);
      }
    }
  }
  assert.equal(retained.size, walls.length);
  assert.equal(fresh.size, 5);
});

test.each([cube, unitBox, drum])("a carried corner reaches the turned $kind wall", (solid) => {
  const rotation = { x: 0, y: 0, z: 0.8, w: 0.6 };
  const transform = { ...solid.transform, rotation };
  const wall = { ...solid, transform };
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0.8, 0.6, 0, 0, 0, 0, 0, 0, 1);
  const tip = { ...unitRod, radius: step };
  const reading = surfaceQuery([tip], wall, 1e-20, poses)("inside", 0, -step, "below")[0]!;
  assert.ok(Math.abs(reading.pointB.y) > 0.27);
  assert.ok(Math.abs(reading.pointB.x) > 0.95);
  const face = { ...flat, transform, positions: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0.5) };
  const ask = surfaceQuery([face], wall, 1e-20);
  ask("inside", step, 0, "below");
});

test("a zero pose allowance preserves faults and spans without refining a cylinder", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [drum, { ...TRIANGLE_SOLID, radius: 0.125, material: "stone" }, flat, unitBox]
      .map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const grounds = prepareClearanceGrounds()(prepared.value);
  let refinements = 0, placements = 0;
  const asked: AutoMoviePhysicsClearanceProof.IAsked = {
    pairs: [0, 1, 2].map((a) => ({ type: "apart", a, b: a < 2 ? 1 - a : 3, gap: 0 })),
    domain: [{ from: 0, to: 1 }], slack: 1e-5, most: 0, resolution: Float64Array.of(0.5), until: "whole",
    place: () => { ++placements; }, vary: () => { ++placements; },
  };
  const observed: typeof grounds = {
    ...grounds,
    partOf(link, slack) {
      if (link === 0 && slack < Infinity) ++refinements;
      return grounds.partOf(link, slack);
    },
  };
  const result = proveClearance(observed, asked);
  assert.ok(result.success);
  assert.equal(refinements, 0);
  assert.equal(placements, 0);
  assert.deepEqual(result.value.map(({ type }) => type), ["undecided", "undecided", "untested"]);
  assert.match(result.value[2]!.reason!, /open surface/);
  for (const row of result.value.slice(0, 2)) {
    assert.equal(row.least, -Infinity);
    assert.deepEqual(row.spans[0]!.from, Float64Array.of(0));
    assert.deepEqual(row.spans[0]!.to, Float64Array.of(1));
    assert.equal(row.spans[0]!.worst, null);
  }
  assert.deepEqual(result, AutoMoviePhysicsClearanceProof.prove({ ...asked, bodies: prepared.value }));
  const positive = { ...asked, slack: 0.001, most: 1,
    place: (_: Float64Array, out: Float64Array) => {
      ++placements;
      for (let i = 6; i < out.length; i += 7) out[i] = 1;
    },
  };
  const checked = proveClearance(observed, positive);
  assert.ok(refinements > 0 && placements > 0);
  assert.deepEqual(checked, AutoMoviePhysicsClearanceProof.prove({ ...positive, bodies: prepared.value }));
});

test.each([8, 16])("a packed ball query visits all %i competing faces with one projection record", (count) => {
  const mesh = { ...flat, indices: Uint32Array.from({ length: 3 * count }, (_, i) => i % 3) };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [{ ...TRIANGLE_SOLID, radius: 0.125, material: "stone" }, mesh].map((solid) => ({
      parent: -1, line: null, solids: [solid],
    })),
  });
  assert.ok(prepared.success);
  const ball = gatherClearanceSolids(prepared.value, 0)[0]!;
  const surface = gatherClearanceSolids(prepared.value, 1)[0]!;
  assert.ok(ball.type === "convex" && surface.type === "surface");
  const { tree } = surface;
  assert.equal(tree.byteLength, 8 * (SURFACE_TREE_HEADER + 8 * tree[0]! + 9 * count));
  assert.equal(tree.source, undefined);
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  function run(shared: boolean, a: IClearanceConvex, b: IClearanceSurface) {
    let allocated = 0, writes = 0, expansions = 0;
    function create() {
      const work = createClearanceWorkspace([a, b]);
      assert.equal(work.sphereFace, undefined);
      return new Proxy(work, {
        get(target, key) {
          if (key === "surfaceSeparation") ++expansions;
          return Reflect.get(target, key, target);
        },
        set(target, key, value) {
          if (key === "sphereFace") {
            ++allocated;
            const face = value as IClearanceConvex["corners"];
            // Observe only this workspace's nine-coordinate triangle.
            const vertices = new Proxy(face.vertices, {
              set(buffer, property, coordinate) {
                ++writes;
                return Reflect.set(buffer, property, coordinate, buffer);
              },
              get(buffer, property) {
                const member = Reflect.get(buffer, property, buffer);
                return typeof member === "function" ? member.bind(buffer) : member;
              },
            });
            Object.defineProperty(face, "vertices", { value: vertices });
          }
          return Reflect.set(target, key, value, target);
        },
      });
    }
    const first = create();
    const results = [0.25, 0, 0.25, -0.25].map((y, i) => {
      const work = shared || i === 0 ? first : create();
      const before = work.separation;
      places[1] = y;
      const out = createClearanceReadout();
      assert.ok(readSurfaceDistance("apart", a, 0, b, 7, places, Infinity, work, out));
      assert.equal(out.distance, Math.abs(y) - 0.125);
      assert.equal(work.separation, before);
      assert.equal(work.surfaceTriangles.size, 0);
      assert.equal(writes, 9 * count * (i + 1));
      return out;
    });
    assert.equal(expansions, 0);
    assert.equal(allocated, shared ? 1 : results.length);
    return results;
  }
  assert.deepEqual(run(true, ball, surface), run(false, ball, surface));
});

test.each([8, 16])("a turned mesh shares its %i face indices across selections and undo", (count) => {
  const rotation = { x: 0, y: 0, z: 0.6, w: 0.8 };
  let reads = 0;
  const positions = Float64Array.of(1, 0, 0, 1, 0.125, 0, 1, 0, 1);
  const mesh = {
    ...flat, transform: { ...flat.transform, rotation },
    indices: Uint32Array.from({ length: 3 * count }, (_, i) => i % 3),
    get positions() {
      ++reads;
      return positions;
    },
  };
  const edit = { ...mesh, positions: Float64Array.of(2, 0, 0, 2, 0.125, 0, 2, 0, 1) };
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const ball = {
    ...TRIANGLE_SOLID, radius: 0.125, material: "stone",
    transform: { ...TRIANGLE_SOLID.transform, position: { x: 1, y: 0, z: 0.25 } },
  };
  const trees = new Set<Float64Array>();
  const freshTrees = new Set<Float64Array>();
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0.6, 0.8, 0, 0, 0, 0, 0, 0, 1);
  for (const solid of [mesh, mesh, edit, mesh, edit]) {
    const links = [ball, solid].map((s) => ({ parent: -1, line: null, solids: [s] }));
    const before = reads;
    const shared = select({ links });
    if (solid === mesh) assert.equal(reads > before, trees.size === 0);
    const fresh = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(shared.success && fresh.success);
    assert.deepEqual(shared, fresh);
    const surface = gatherClearanceSolids(shared.value, 1)[0]!;
    assert.ok(surface.type === "surface");
    assert.equal(surface.tree.source!.byteLength, count * Uint32Array.BYTES_PER_ELEMENT);
    trees.add(surface.tree);
    freshTrees.add(fresh.value.trees[1]![0]!);
    const pairs = [{ type: "apart", a: 0, b: 1, gap: 0 }] as const;
    const result = AutoMoviePhysicsClearance.prepare({ bodies: shared.value, pairs })(poses);
    assert.deepEqual(result, AutoMoviePhysicsClearanceReading.read({ bodies: fresh.value, pairs, places: poses }));
    assert.ok(result.success);
    assert.equal(result.value[0]!.distance < 0, solid === mesh);
  }
  assert.equal(trees.size, 2);
  assert.equal(freshTrees.size, 5);
});

test("a ball on each of the 26 cube rim points reaches the boundary under either winding", () => {
  const box = closedUnitBoxTopAtZero();
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  for (const indices of [box.indices, box.indices.slice().reverse()]) {
    const ask = surfaceQuery([{ ...TRIANGLE_SOLID, radius: 0.125, material: "stone" }], { ...box, indices }, 1e-20, poses);
    let seen = 0;
    for (const x of [-0.5, 0, 0.5]) for (const y of [-0.5, 0, 0.5]) for (const z of [-1, -0.5, 0]) {
      if (x === 0 && y === 0 && z === -0.5) continue;
      poses.set([x, y, z]);
      const hit = ask("apart", 0, -0.125, "below")[0]!;
      assert.deepEqual(hit.pointB, { x, y, z });
      ++seen;
    }
    assert.equal(seen, 26);
  }
});

test("a primed upper sheet cannot displace the nearest lower sheet on either winding", () => {
  const positions = Float64Array.of(-1, -1, 0, 1, -1, 0, 0, 1, 0, -1, -1, 1, 1, -1, 1, 0, 1, 1);
  const order = Uint32Array.of(0, 1, 2, 3, 4, 5);
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  for (const indices of [order, order.slice().reverse()]) {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ ...TRIANGLE_SOLID, radius: 0.125, material: "stone" }, { ...flat, positions, indices }]
        .map((solid) => ({ parent: -1, line: null, solids: [solid] })),
    });
    assert.ok(prepared.success);
    const bodies = prepared.value;
    const ask = AutoMoviePhysicsClearanceProof.prepare()(bodies);
    for (const z of [0.875, 0.25, 0.875, 0.25]) {
      poses[2] = z;
      const debit: number[] = [];
      const query: AutoMoviePhysicsClearanceProof.IAsked = {
        pairs: [0, 1].map((a) => ({ type: "apart", a, b: 1 - a, gap: 0.75 })),
        domain: [{ from: 0, to: 0 }], resolution: Float64Array.of(0.5),
        slack: 1e-20, most: 1, until: "whole", vary: (_, __, out) => out.fill(0),
        place: (at, out) => { debit.push(at[0]!); out.set(poses); },
      };
      const actual = ask(query);
      assert.deepEqual(actual, AutoMoviePhysicsClearanceProof.prove({ bodies, ...query }));
      assert.deepEqual(debit, [0, 0]);
      assert.ok(actual.success);
      for (const row of actual.value) {
        assert.equal(row.type, "below");
        assert.equal(row.least, z > 0.5 ? 0 : 0.125);
        const worst = row.spans[0]!.worst!;
        assert.equal(worst.distance, row.least);
        assert.equal((row.pair === 0 ? worst.pointB : worst.pointA).z, z > 0.5 ? 1 : 0);
      }
    }
  }
});

test.each([1, 2 ** 50, 2 ** 54])("two turns retain the edge of a mesh at x=%d", (h) => {
  const rotation = { x: 0, y: 0, z: 0.6, w: 0.8 };
  const mesh = {
    ...flat, transform: { ...flat.transform, rotation },
    positions: Float64Array.of(h, 0, 0, h, 0.125, 0, h, 0, 1),
  };
  const radius = h === 1 ? step : 0.015625;
  for (const offset of h === 1 ? [0] : [0, 1]) {
    const poses = Float64Array.of(-0.03 * offset, 0.00875 * offset, 0, 0, 0, 0.6, 0.8, 0, 0, 0, 0, 0, 0, 1);
    const ask = surfaceQuery([{
      ...TRIANGLE_SOLID, material: "stone", radius,
      transform: { ...TRIANGLE_SOLID.transform, position: { x: h, y: 0, z: 0.25 } },
    }], mesh, 1e-20, poses);
    // The binary64 offset is slightly off the turned plane. On a
    // 2^-60 grid the unsigned normal distance is below one grid unit,
    // half the step above -1/64. Only the upper bound rounds up.
    const u = 1n << 60n;
    const fixed = (a: number): bigint => BigInt(a * Number(u));
    const x = u * u - 2n * fixed(0.6) * fixed(0.6);
    const y = 2n * fixed(0.6) * fixed(0.8);
    const dot = x * fixed(poses[0]!) + y * fixed(poses[1]!);
    assert.equal(dot !== 0n, offset === 1);
    assert.ok(dot * dot < x * x + y * y);
    const worst = offset ? AutoMovieGeometryMath.adjacentFloat64(-radius, true) : -radius;
    const hits = ask("apart", 0, -radius, "below", -radius, worst);
    assert.deepEqual(hits[0]!.pointB, hits[1]!.pointA);
    assert.equal(hits[0]!.pointB.z, 0.25);
  }
});

test("a cylinder below the representable spread retains its actual enclosure", () => {
  // Check the count before any request can allocate that many facets.
  assert.ok(cylinderSides(1, 1e-20 / 8).sides > 74_000_000);
  const { sides, excess } = planCylinder(1, 1e-20 / 8);
  assert.ok(sides <= 4096);
  assert.equal(excess, cylinderSpread(1, sides));
  assert.ok(excess > 1e-20);
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [drum, { ...TRIANGLE_SOLID, radius: 0.125, material: "stone" }].map(
      (solid) => ({ parent: -1, line: null, solids: [solid] }),
    ),
  });
  assert.ok(prepared.success);
  const bodies = prepared.value;
  const wall = prepareClearancePart(bodies, 0, 1e-20).solids[0]!;
  assert.ok(wall.type === "convex");
  assert.equal(wall.corners, bodies.cores[0]![0]);
  assert.equal(wall.spread, excess);
  const proof = AutoMoviePhysicsClearanceProof.prove({
    bodies, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
    domain: [{ from: 0, to: 0 }], resolution: Float64Array.of(0.5),
    slack: 1e-20, most: 1, until: "whole", vary: (_, __, out) => out.fill(0),
    place: (_, out) => out.set([0, 0, 0, 0, 0, 0, 1, 1.125, 0, 0, 0, 0, 0, 1]),
  });
  assert.ok(proof.success);
  assert.equal(proof.value[0]!.type, "undecided");
});

test.each([cube, drum])("the $kind wall retains the corner before subtracting the ball radius", (wall) => {
  for (const breach of [true, false]) for (const cycle of [false, true]) {
    const rotation = cycle ? { x: 0.5, y: 0.5, z: 0.5, w: 0.5 } : wall.transform.rotation;
    const x = breach ? 0.875 : 1;
    const shift = breach ? step : -step;
    const poses = Float64Array.of(cycle ? 0 : shift, cycle ? shift : 0, 0, rotation.x, rotation.y, rotation.z,
      rotation.w, 0, 0, 0, 0, 0, 0, 1);
    const ball = {
      ...TRIANGLE_SOLID, material: "stone", radius: breach ? 0.125 : step / 2,
      transform: { ...TRIANGLE_SOLID.transform, position: { x, y: 0, z: 0 } },
    };
    const target = { ...wall, transform: { ...wall.transform, rotation } };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [ball, target].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
    });
    assert.ok(prepared.success);
    const reader = AutoMoviePhysicsClearance.prepare({
      bodies: prepared.value, pairs: [{ type: "inside", a: 0, b: 1, gap: 0 }],
    });
    const unlimited = reader(poses);
    assert.ok(unlimited.success);
    assert.equal(unlimited.value[0]!.distance, breach ? -step : step / 2);
    if (wall.kind === "cylinder") assert.ok(planCylinder(1, 1e-20 / 8).sides <= 4096);
    const hit = surfaceQuery([ball], target, 1e-20, poses)(
      "inside", 0, breach ? -step : step / 2, breach ? "below" : "clear",
    )[0]!;
    assert.equal(hit.pointB[cycle ? "y" : "x"], 1);
  }
});

const closed = closedUnitBoxTopAtZero();
const wideWall = { ...closed, positions: closed.positions.map((v) => 4 * v) };
const sheet = {
  ...cube, points: [{ x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }],
};
test.each([
  [unitBox, unitBox, 2], [rod, rod, 2.25], [rod, unitBox, 2.125], [rod, sheet, 1.125],
  [rod, flat, 1.125], [unitBox, flat, 1], [unitBox, wideWall, 3], [rod, wideWall, 3.125],
] as const)("translated supports at row %# with independent placements agree through opening proofs", (a, b, y) => {
  const poses = Float64Array.of(0, step, 0, 0, 0, 0, 1, 0, y, b === wideWall ? 2 : 0, 0, 0, 0, 1);
  const ask = surfaceQuery([a], b, 1e-20, poses);
  const openBox = b === flat && a === unitBox;
  ask("apart", 0, -step, openBox ? "untested" : "below");
  ask("apart", 0.125, -step, "below", -2 * step);
  if (openBox) return;
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [a, b].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const times: number[] = [];
  const query: AutoMoviePhysicsClearanceProof.IOpeningPiecesProps = {
    ask: AutoMoviePhysicsClearanceProof.prepare()(prepared.value), pairs: [{ a: 0, b: 1 }, { a: 1, b: 0 }],
    domain: { from: 0, to: 1 }, resolution: 0.5, gap: 0, slacks: [1e-20], most: () => 8,
    place: (at, out) => { times.push(at[0]!); out.set(poses); }, vary: (_, __, out) => out.fill(0),
  };
  const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces(query);
  const debit = times.splice(0);
  assert.ok(debit.length > 0 && debit.length <= 8);
  assert.deepEqual(pieces, AutoMoviePhysicsClearanceProof.proveOpeningPieces({
    ...query, ask: (props) => AutoMoviePhysicsClearanceProof.prove({ ...props, bodies: prepared.value }),
  }));
  assert.deepEqual(times, debit);
  assert.deepEqual(pieces.undecided, []);
  assert.equal(pieces.minimumLowerBound, Infinity);
  assert.deepEqual(pieces.blocked.map(({ pair, start, end, gapUpperBound }) => [pair, start, end, gapUpperBound]),
    [[0, 0, 1, -step], [1, 0, 1, -step]]);
  assert.deepEqual(pieces.blocked.map((piece) => piece.worst.distance), [-step, -step]);
});

test.each([-step, step])("moving the translation into a solid preserves the signed offset %d", (y) => {
  for (const moved of [true, false]) {
    const translate = (value: number) => ({ ...flat.transform, position: { x: 0, y: value, z: 0 } });
    const a = moved ? { ...rod, transform: translate(y) } : rod;
    const b = { ...flat, transform: translate(1.125) };
    const poses = Float64Array.of(0, moved ? 0 : y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const ask = surfaceQuery([a], b, 1e-20, poses);
    ask("apart", 0, -y, y > 0 ? "below" : "clear");
    if (y < 0) ask("apart", step / 2, step, "clear");
  }
});

test("mesh rotation keeps a unit edge through cancellation of a large link translation", () => {
  for (const x of [0, 2 ** 54, -(2 ** 54)]) {
    const wall = {
      ...closedUnitBoxTopAtZero(), closed: false,
      positions: Float64Array.of(x, 0, 0, x, 1, 0, x, 0, 1), indices: Uint32Array.of(0, 1, 2),
      transform: { ...TRIANGLE_SOLID.transform, rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 } },
    };
    const ask = surfaceQuery([{
      ...TRIANGLE_SOLID, material: "stone", radius: 0.3125,
      transform: { ...TRIANGLE_SOLID.transform, position: { x: 0.25, y: 0.25, z: 0.25 } },
    }], wall, 1e-20, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, -x, 0, 0, 0, 0, 1));
    const hits = ask("apart", 0, -0.0625, "below");
    assert.deepEqual(hits[0]!.pointB, { x: 0.25, y: 0, z: 0.25 });
    assert.deepEqual(hits[1]!.pointA, hits[0]!.pointB);
  }
});

test.each([unitBox, { ...unitRod, radius: 0.125 }])("placed $kind support survives pruning and projection", (solid) => {
  const y = solid.kind === "box" ? 1 : 1.125;
  const wall = {
    ...closedUnitBoxTopAtZero(), closed: false, indices: Uint32Array.of(0, 1, 2),
    positions: Float64Array.of(-1, y, -1, 1, y, -1, 0, y, 1),
  };
  const ask = surfaceQuery([solid], wall, 1e-20, Float64Array.of(0, step, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  const hits = ask("apart", 0, -step, solid.kind === "box" ? "untested" : "below");
  assert.equal(hits[0]!.pointA.y, y);
  assert.equal(hits[0]!.pointB.y, y);
  assert.deepEqual(hits[1]!.pointA, hits[0]!.pointB);
  // Subtracting the requested gap rounds the lower endpoint down by half an ulp.
  ask("apart", 0.125, -step, "below", -2 * step);
});

test.each([unitBox, unitRod])("a $kind wall measures the original placed centre", (wall) => {
  for (const breach of [true, false]) {
    const x = breach ? 0.875 : 1;
    const ball = {
      ...TRIANGLE_SOLID, material: "stone", radius: breach ? 0.125 : step / 2,
      transform: { ...TRIANGLE_SOLID.transform, position: { x, y: 0, z: 0 } },
    };
    const ask = surfaceQuery([ball], wall, 1e-20,
      Float64Array.of(breach ? step : -step, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    const hit = ask("inside", 0, breach ? -step : step / 2, breach ? "below" : "clear")[0]!;
    assert.equal(hit.pointB.x, 1);
    assert.equal(hit.normal.x, 1);
  }
});

test.each([-600, -300, -220, -200, 0, 220, 540])("a closed wall preserves ray parity at 2^%i metres", (power) => {
  const s = 2 ** power;
  const wall = closedUnitBoxTopAtZero();
  const ask = surfaceQuery([{
    ...TRIANGLE_SOLID, material: "stone", radius: s / 8,
    transform: { ...TRIANGLE_SOLID.transform, position: { x: 0, y: 0, z: -s / 2 } },
  }], { ...wall, positions: wall.positions.map((v) => s * v) }, s * 1e-20);
  ask("apart", 0, -5 * s / 8, "below");
  ask("inside", 0, 3 * s / 8, "clear");
});

test.each([-540, -600])("a small face survives area testing at 2^%i metres", (power) => {
  const s = 2 ** power;
  for (const extra of [false, true]) {
    const points = [0, 0, 0, s, 0, 0, 0, s, 0];
    if (extra) points.push(0, 0, 10, 4, 0, 10, 0, 1, 10);
    const mesh = {
      ...closedUnitBoxTopAtZero(), closed: false, positions: Float64Array.from(points),
      indices: Uint32Array.from({ length: points.length / 3 }, (_, i) => i),
    };
    const ask = surfaceQuery([{
      ...TRIANGLE_SOLID, material: "stone", radius: s / 2,
      transform: { ...TRIANGLE_SOLID.transform, position: { x: s / 4, y: s / 4, z: s / 4 } },
    }], mesh, s * 1e-20);
    const hits = ask("apart", 0, -s / 4, "below");
    assert.deepEqual(hits[0]!.pointB, { x: s / 4, y: s / 4, z: 0 });
    assert.deepEqual(hits[1]!.pointA, hits[0]!.pointB);
  }
});

test("a mesh wall orders margins below a coordinate tick and retains the first exact tie", () => {
  for (const equal of [false, true]) for (const reverse of [false, true]) {
    const balls = [-0.25, 0.25].map((x) => ({
      ...TRIANGLE_SOLID, material: "stone", radius: 2 ** (equal || x > 0 ? -57 : -58),
      transform: { ...TRIANGLE_SOLID.transform, position: { x, y: 0, z: -0.5 } },
    }));
    if (reverse) balls.reverse();
    const ask = surfaceQuery(balls, closedUnitBoxTopAtZero(), 1e-20);
    for (const gap of [0, 0.25]) {
      // The larger radius removes 2^-57 m from the quarter-metre
      // margin. It rounds back to 0.25 but exceeds the 1e-20 m slack.
      const hit = ask("inside", gap, 0.25, gap === 0 ? "clear" : "below", 0.25 - 2 ** -55)[0]!;
      const sign = equal && !reverse ? -1 : 1;
      assert.equal(hit.pointB.x, sign * 0.5);
      assert.equal(hit.normal.x, sign);
    }
  }
});

test.each(["mesh", "sphere", "nested"])("several %s walls compare the widest exact margin before choosing the tightest ball", (kind) => {
  const wall = closedUnitBoxTopAtZero();
  const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  for (const direction of [-1, 1]) for (const order of [-1, 1]) {
    const walls = [-order, order].map((sign): IAutoMovieRigSolid => {
      if (kind === "nested") return sign === 1 ? wall : {
        ...wall, positions: wall.positions.map((v) => v / 2),
        transform: { ...wall.transform, position: { x: 0, y: 0, z: -0.25 } },
      };
      const position = { x: sign * 0.25, y: 0, z: kind === "sphere" ? -0.5 : 0 };
      const transform = { ...wall.transform, position };
      return kind === "mesh" ? { ...wall, transform } :
        { ...TRIANGLE_SOLID, transform, material: "stone", radius: 0.5 };
    });
    // Each ball has more room in the wall on its own side. The right
    // ball has the larger radius and therefore the smaller maximum.
    const nested = kind === "nested";
    const balls = [-direction, direction].map((sign) => ({
      ...TRIANGLE_SOLID, material: "stone", radius: sign > 0 ? 2 ** (nested ? -55 : -57) : 2 ** -58,
      transform: { ...TRIANGLE_SOLID.transform, position: { x: sign * (nested ? 0.25 : 2 ** -60), y: 0, z: -0.5 } },
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [balls, walls].map((solids) => ({ parent: -1, line: null, solids })),
    });
    assert.ok(prepared.success);
    const props = { bodies: prepared.value, pairs: [{ type: "inside", a: 0, b: 1, gap: 0.25 }] } as const;
    const read = AutoMoviePhysicsClearance.prepare(props);
    for (const near of [undefined, 0]) {
      const result = read(poses, near);
      assert.ok(result.success);
      assert.deepEqual(result, AutoMoviePhysicsClearanceReading.read({
        ...props, places: poses, ...(near !== undefined && { near }),
      }));
      const hit = result.value[0]!;
      assert.equal(hit.exact, false);
      // The combined wall reports a lower bound, so rounding up to the
      // 0.25 cutoff would contradict admission.
      assert.equal(hit.distance, AutoMovieGeometryMath.adjacentFloat64(0.25, false));
      assert.equal(hit.pointA.x, nested ? 0.25 : 2 ** -60 - 2 ** -57);
      assert.equal(hit.pointB.x, nested ? 0.5 : -0.25);
      assert.equal(hit.normal.x, nested ? 1 : -1);
    }
  }
});

test("a single wall proves containment depth until the box crosses a second wall", () => {
  const box = { ...unitBox, halfExtents: { x: 0.125, y: 0.125, z: 0.125 } };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [box, closedUnitBoxTopAtZero()].map((solid) => ({
      parent: -1, line: null, solids: [solid],
    })),
  });
  assert.ok(prepared.success);
  const pairs = [{ type: "inside", a: 0, b: 1, gap: 0 }] as const;
  const props = { bodies: prepared.value, pairs };
  const read = AutoMoviePhysicsClearance.prepare(props);
  const places = Float64Array.of(0, 0, -1 / 16, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  for (const x of [0, 7 / 16, -7 / 16, 0]) {
    places[0] = x;
    const answer = read(places);
    assert.ok(answer.success);
    assert.deepEqual(answer, AutoMoviePhysicsClearanceReading.read({ ...props, places }));
    const hit = answer.value[0]!;
    // At either rim the farthest corner protrudes by 1/16 m along
    // each of two perpendicular axes. One plane alone misses the diagonal.
    const distance = x === 0 ? -1 / 16 : -Math.SQRT2 / 16;
    assert.ok(hit.near <= distance && distance <= hit.far);
    if (x === 0) {
      assert.ok(hit.exact);
      assert.equal(hit.distance, distance);
      assert.equal(hit.pointA.z, 1 / 16);
      assert.equal(hit.pointB.z, 0);
      assert.equal(hit.normal.z, 1);
    } else assert.ok(hit.far < -1 / 16);
  }
});

test.each(["capsule", "box"] as const)("an open cut retains the signed %s depth and both witnesses", (kind) => {
  const common = { id: "solid", material: "stone", transform: TRIANGLE_SOLID.transform };
  const solid: IAutoMovieRigSolid = kind === "capsule"
    ? { ...common, kind, halfLength: 1, radius: 0.125 }
    : { ...common, kind, halfExtents: { x: 1, y: 1, z: 1 } };
  const y = 0.9375;
  const face = (h: number) => [-1, h, -1, 1, h, -1, 0, h, 1];
  for (const heights of [[y], [1, y], [y, 1], [1, 2, 3, 4, 5, y]]) {
    const mesh = {
      ...closedUnitBoxTopAtZero(), closed: false, positions: Float64Array.from(heights.flatMap(face)),
      indices: Uint32Array.from({ length: 3 * heights.length }, (_, i) => i),
    };
    const ask = surfaceQuery([solid], mesh, 0.001);
    const tip = kind === "capsule" ? 1.125 : 1;
    for (const gap of [0, 0.125, y - tip, y - tip + 2 ** -54]) {
      const unsupported = gap + (kind === "box" ? 0 : 0.125) <= 0.001;
      // Each reach is below 2 m. The intersecting face's centre has 1-norm
      // below 2 m. Each frame allows 64 roundings at that combined scale.
      const rounding = 2 * 64 * (2 + 2 + 2) * Number.EPSILON;
      const hits = ask("apart", gap, y - tip, unsupported ? "untested" : "below", y - tip, y - tip, rounding);
      assert.equal(hits[0]!.pointA.y, tip);
      assert.equal(hits[0]!.pointB.y, y);
      assert.deepEqual(hits[1]!.pointA, hits[0]!.pointB);
      assert.deepEqual(hits[1]!.pointB, hits[0]!.pointA);
    }
  }
});

describe("readSurfaceDistance closed-surface face and edge cuts", (): void => {
  test("a placed sphere keeps the side of a closed wall below a coordinate tick", (): void => {
    const step = 2 ** -56;
    const ball = {
      ...TRIANGLE_SOLID, material: "stone", radius: step / 2,
      transform: { ...TRIANGLE_SOLID.transform, position: { x: 0.5, y: 0, z: -0.5 } },
    };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [ball, closedUnitBoxTopAtZero()].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
    });
    assert.ok(prepared.success);
    const read = AutoMoviePhysicsClearance.prepare({
      bodies: prepared.value, pairs: [
        { type: "apart", a: 0, b: 1, gap: 0 },
        { type: "apart", a: 1, b: 0, gap: 0 },
        { type: "inside", a: 0, b: 1, gap: 0 },
      ],
    });
    for (const x of [-step, step]) {
      const poses = Float64Array.of(x, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
      for (const near of [undefined, 0]) {
        const result = read(poses, near);
        assert.ok(result.success);
        for (const [i, hit] of result.value.entries()) {
          const gap = (i === 2 ? -x : x) - ball.radius;
          assert.equal(hit.exact, near === undefined || gap < 0);
          if (hit.exact) {
            assert.equal(hit.distance, gap);
            assert.equal(hit.normal.x, i === 0 ? -1 : 1);
          }
        }
      }
    }
  });

  test.each([8, 16])("a prepared %i-sided cylinder shares corner indexing across connectivity and cuts", (sides) => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [closedCylinder(0.125, 0.125, sides), closedUnitBoxTopAtZero()].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    assert.ok(prepared.success);
    const read = AutoMoviePhysicsClearance.prepare({
      bodies: prepared.value, pairs: [{ type: "inside", a: 0, b: 1, gap: 0 }],
    });
    const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const tree = prepared.value.trees[0]![0]!;
    for (const z of [-0.5, 0, -0.5, 0, -0.0625, 0]) {
      poses[2] = z;
      const result = read(poses);
      assert.ok(result.success);
      assert.deepEqual(result, AutoMoviePhysicsClearanceReading.read({
        bodies: prepared.value, pairs: [{ type: "inside", a: 0, b: 1, gap: 0 }], places: poses,
      }));
      if (z !== -0.5 || sides === 8) assert.equal(result.value[0]!.distance, z === -0.5 ? 0.375 : -(0.125 + z));
      else assert.ok(Math.abs(result.value[0]!.distance - 0.375) <= Number.EPSILON / 4);
    }

    // Count only reads of this packed vertex view. Two independently
    // prepared consumers must do more work than the shared reader.
    let reads = 0, indexing = false;
    const counted = new Proxy(tree, {
      get(target, key) {
        if (key !== "subarray") return Reflect.get(target, key, target);
        return (start: number, end?: number) => new Proxy(target.subarray(start, end), {
          get(view, property) {
            if (indexing && typeof property === "string" && /^\d+$/.test(property)) ++reads;
            const value = Reflect.get(view, property, view);
            return typeof value === "function" ? value.bind(view) : value;
          },
        });
      },
    });
    const mesh = closedCylinder(0.125, 0.125, sides);
    const wall = gatherClearanceSolids(prepared.value, 1)[0]!;
    assert.ok(wall.type === "surface");
    function measure(shared: boolean, outer: IClearanceSurface) {
      reads = 0;
      indexing = true;
      const inner = packSurface(mesh, counted);
      const scan = shared ? inner : packSurface(mesh, counted);
      const observed = {
        ...inner,
        starts: () => observe(inner.starts),
        firsts: () => observe(scan.firsts),
      };
      indexing = false;
      assert.equal(reads, 0);
      const components = observed.starts();
      assert.equal(components.byteLength, Int32Array.BYTES_PER_ELEMENT);
      assert.equal(reads, 4 * sides * 9);
      const first = inner.firsts();
      assert.equal(first.byteLength, 4 * sides * 3 * Int32Array.BYTES_PER_ELEMENT);
      const work = createClearanceWorkspace([observed, outer]);
      const results = [-0.5, 0, -0.5, 0, -0.0625, 0].map((z) => {
        poses[2] = z;
        const out = createClearanceReadout();
        assert.ok(readSurfaceDistance("inside", observed, 0, outer, 7, poses, Infinity, work, out));
        return out;
      });
      const leaders = observed.firsts();
      assert.equal(leaders.byteLength, 4 * sides * 3 * Int32Array.BYTES_PER_ELEMENT);
      assert.equal(observed.firsts(), leaders);
      assert.equal(observed.starts(), inner.starts());
      assert.equal(inner.firsts(), first);
      assert.equal(first === leaders, shared);
      return results;
    }
    function observe(index: () => Int32Array): Int32Array {
      indexing = true;
      try {
        return index();
      } finally {
        indexing = false;
      }
    }
    // Four triangles per side, nine coordinates per triangle.
    const budget = 4 * sides * 9;
    const control = measure(false, wall);
    assert.ok(reads > budget);
    assert.deepEqual(measure(true, wall), control);
    assert.ok(reads <= budget);
  });

  test.each([8, 16])("a cut through a %i-sided cylinder probes each corner once in tree order", (sides) => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [closedCylinder(0.125, 0.125, sides), closedUnitBoxTopAtZero()].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    assert.ok(prepared.success);
    const inner = gatherClearanceSolids(prepared.value, 0)[0]!;
    const wall = gatherClearanceSolids(prepared.value, 1)[0]!;
    assert.ok(inner.type === "surface" && wall.type === "surface");
    const poses = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    let probes = 0;
    const counted: IClearanceSurface = {
      ...wall,
      holds(...args) {
        ++probes;
        return wall.holds(...args);
      },
    };
    const all = Int32Array.from({ length: inner.corners.count }, (_, index) => index);
    const repeated = { ...inner, firsts: () => all };
    const work = createClearanceWorkspace([inner, wall]);
    function read(solid: IClearanceSurface) {
      probes = 0;
      const out = createClearanceReadout();
      assert.ok(readSurfaceDistance("inside", solid, 0, counted, 7, poses, 0, work, out, { refineNear: false }));
      return out;
    }
    for (const z of [0, -0.0625, 0]) {
      poses[2] = z;
      const reference = read(repeated);
      assert.equal(probes, 1 + 12 * sides);
      assert.deepEqual(read(inner), reference);
      assert.equal(probes, 1 + 2 * sides + 2);
      assert.equal(reference.far, -(0.125 + z));
    }
  });

  test("a deepest corner excludes shallower probes before winding without hiding a deeper cut", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const poses: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    for (const x of [0, 0.49]) {
      let rays: number = 0;
      const counted: IClearanceSurface = {
        ...surface,
        holds: (tree, px, py, pz): boolean => {
          ++rays;
          return surface.holds(tree, px, py, pz);
        },
      };
      const a: IClearanceConvex = {
        type: "convex", solid: TRIANGLE_SOLID, spread: 0,
        corners: packTriangle(Float64Array.of(x, 0, -0.5, -1, -0.2, -0.5, -1, 0.2, -0.5), 0),
      };
      const out = createClearanceReadout();
      assert.ok(readSurfaceDistance("apart", a, 0, counted, 7, poses, 0.01, createClearanceWorkspace(solids), out, { refineNear: false }));
      if (x === 0) {
        assert.ok(Math.abs(out.far + 0.5) < 1e-12);
        assert.equal(rays, 2);
      } else {
        assert.ok(out.far < -0.24);
        assert.ok(rays > 2);
      }
    }
  });

  test("orients inward normal and witnesses depth when all triangle corners lie outside a closed cylinder", (): void => {
    const radius: number = 0.11;
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedCylinder(radius, 0.25, 20)] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    assert.equal(solids.length, 1);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    assert.equal(surface.type, "surface");
    assert.equal(surface.closed, true);

    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Sweep across 20 azimuthal angles and both winding orders so two-sided face separation
    // sees both normal signs while all 3 corners stay strictly outside the cylinder.
    for (let step: number = 0; step < 20; ++step) {
      const theta: number = (2 * Math.PI * (step + 0.35)) / 20;
      const nx: number = AutoMovieGeometryMath.cos(theta);
      const nz: number = AutoMovieGeometryMath.sin(theta);
      const tx: number = -nz;
      const tz: number = nx;
      const rMid: number = radius - 0.002;
      const halfSpan: number = 0.045;
      const p0x: number = rMid * nx - halfSpan * tx;
      const p0z: number = rMid * nz - halfSpan * tz;
      const p1x: number = rMid * nx + halfSpan * tx;
      const p1z: number = rMid * nz + halfSpan * tz;
      const p2x: number = (radius + 0.008) * nx;
      const p2z: number = (radius + 0.008) * nz;

      for (const flip of [false, true] as const) {
        const vertices: Float64Array = flip
          ? Float64Array.of(p0x, -0.02, p0z, p2x, 0.04, p2z, p1x, -0.02, p1z)
          : Float64Array.of(p0x, -0.02, p0z, p1x, -0.02, p1z, p2x, 0.04, p2z);
        const tri: IClearanceConvex = {
          type: "convex",
          solid: TRIANGLE_SOLID,
          corners: packTriangle(vertices, 0),
          spread: 0,
        };
        const out = createClearanceReadout();
        const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
        assert.equal(hit, true, `step=${step} flip=${flip} must hit`);

        const radialDot: number = out.normal.x * nx + out.normal.z * nz;
        assert.ok(
          radialDot < -0.5,
          `step=${step} flip=${flip}: expected inward normal (dot < -0.5), got ${radialDot}`,
        );

        const witnessed: number =
          (out.pointB.x - out.pointA.x) * out.normal.x +
          (out.pointB.y - out.pointA.y) * out.normal.y +
          (out.pointB.z - out.pointA.z) * out.normal.z;
        assert.ok(out.far < -0.0005, `step=${step} flip=${flip}: expected negative out.far, got ${out.far}`);
        assert.ok(Math.abs(witnessed - out.far) < 1e-12, `witnessed=${witnessed} vs far=${out.far}`);
        assert.ok(out.near <= out.far + 1e-12, `near=${out.near} > far=${out.far}`);
        assert.ok(out.near > -0.015, `step=${step} flip=${flip}: moveOut failed, near=${out.near}`);
      }
    }
  });

  test("preserves exact positive gap for a parallel triangle at z = 2^-31 in the touch band above a closed unit box", (): void => {
    const gap: number = 1 / 2_147_483_648; // 2^-31 (~4.6566e-10 m), strictly inside TOUCH * (reachA + reachB)
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(-0.1, -0.1, gap, -0.1, 0.1, gap, 0.1, -0.1, gap)
        : Float64Array.of(-0.1, -0.1, gap, 0.1, -0.1, gap, -0.1, 0.1, gap);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: must hit within 0.05`);

      // Must NOT fabricate far = 0 or overwrite pointA with B's surface point (z = 0).
      assert.ok(out.far > 0, `flip=${flip}: far must remain strictly positive, got ${out.far}`);
      assert.ok(Math.abs(out.far - gap) <= 1e-15, `flip=${flip}: far=${out.far} expected ${gap}`);
      assert.ok(Math.abs(out.near - gap) <= 1e-15, `flip=${flip}: near=${out.near} expected ${gap}`);
      assert.ok(Math.abs(out.pointA.z - gap) <= 1e-15, `flip=${flip}: pointA.z=${out.pointA.z} must stay on A (${gap})`);
      assert.ok(Math.abs(out.pointB.z) <= 1e-15, `flip=${flip}: pointB.z=${out.pointB.z} must stay on B (0)`);
      assert.ok(out.normal.z < -0.999999, `flip=${flip}: expected inward -Z normal, got ${out.normal.z}`);
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - gap) <= 1e-15, `flip=${flip}: witnessed=${witnessed} expected ${gap}`);
    }
  });

  test("refines an off-centre through-cut that misses corners, centroid, and all edge midpoints on a closed box", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Slice edge v0-v1 obliquely across the top-right box edge (x = 0.5, z = 0) near t = 0.2:
    // v0 = (0.48, 0, +0.02) (outside: z > 0)
    // v1 = (0.58, 0, -0.08) (outside: x > 0.5)
    // Along edge v0-v1: x(t) = 0.48 + 0.10*t, z(t) = 0.02 - 0.10*t -> x + z = 0.50!
    // Shift slightly inward to x + z = 0.494:
    //   v0 = (0.474, 0, +0.02) (outside: z = +0.02)
    //   v1 = (0.574, 0, -0.08) (outside: x = 0.574 > 0.5)
    //   v2 = (0.56, 0.06, +0.04) (outside: x > 0.5, z > 0)
    // At t = 0.23 along v0-v1: x = 0.497 (< 0.5), z = -0.003 (< 0) -> 3 mm inside the box!
    // Check corners, centroid, and all 3 edge midpoints:
    //   midpoint(v0,v1) = (0.524, 0, -0.03) -> x > 0.5 (OUTSIDE!)
    //   midpoint(v1,v2) = (0.567, 0.03, -0.02) -> x > 0.5 (OUTSIDE!)
    //   midpoint(v2,v0) = (0.517, 0.03, +0.03) -> x > 0.5, z > 0 (OUTSIDE!)
    //   centroid = (0.536, 0.02, -0.0067) -> x > 0.5 (OUTSIDE!)
    const v0: readonly [number, number, number] = [0.474, 0, 0.02];
    const v1: readonly [number, number, number] = [0.574, 0, -0.08];
    const v2: readonly [number, number, number] = [0.56, 0.06, 0.04];

    const outsideProbes: readonly (readonly [number, number, number])[] = [
      v0,
      v1,
      v2,
      [(v0[0] + v1[0] + v2[0]) / 3, (v0[1] + v1[1] + v2[1]) / 3, (v0[2] + v1[2] + v2[2]) / 3],
      [0.5 * (v0[0] + v1[0]), 0.5 * (v0[1] + v1[1]), 0.5 * (v0[2] + v1[2])],
      [0.5 * (v1[0] + v2[0]), 0.5 * (v1[1] + v2[1]), 0.5 * (v1[2] + v2[2])],
      [0.5 * (v2[0] + v0[0]), 0.5 * (v2[1] + v0[1]), 0.5 * (v2[2] + v0[2])],
    ];
    for (const [x, y, z] of outsideProbes) {
      const outside: boolean = x > 0.5 || x < -0.5 || y > 0.5 || y < -0.5 || z > 0 || z < -1;
      assert.equal(outside, true, `setup probe (${x},${y},${z}) must lie outside box`);
    }

    const bary: Float64Array = new Float64Array(3);
    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(v0[0], v0[1], v0[2], v2[0], v2[1], v2[2], v1[0], v1[1], v1[2])
        : Float64Array.of(v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: must detect off-centre through-cut`);

      // Must recover a genuine negative interior depth (true deepest is -3 mm; refinement must find < -1 mm).
      assert.ok(out.far < -0.001, `flip=${flip}: expected refined negative out.far < -1 mm, got ${out.far}`);
      assert.ok(out.near <= out.far + 1e-12, `flip=${flip}: near=${out.near} > far=${out.far}`);

      // Verify out.pointA genuinely lies on triangle A.
      AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
        out.pointA.x,
        out.pointA.y,
        out.pointA.z,
        v0[0],
        v0[1],
        v0[2],
        v1[0],
        v1[1],
        v1[2],
        v2[0],
        v2[1],
        v2[2],
        bary,
      );
      const px: number = bary[0]! * v0[0] + bary[1]! * v1[0] + bary[2]! * v2[0];
      const py: number = bary[0]! * v0[1] + bary[1]! * v1[1] + bary[2]! * v2[1];
      const pz: number = bary[0]! * v0[2] + bary[1]! * v1[2] + bary[2]! * v2[2];
      const distToA: number = Math.sqrt(
        (out.pointA.x - px) ** 2 + (out.pointA.y - py) ** 2 + (out.pointA.z - pz) ** 2,
      );
      assert.ok(distToA <= 1e-12, `flip=${flip}: pointA must lie on triangle A, off by ${distToA}`);

      // Normal must point inward into the box (negative X or negative Z component at edge x=0.5, z=0).
      assert.ok(
        out.normal.x < -0.5 || out.normal.z < -0.5,
        `flip=${flip}: expected inward normal into box, got (${out.normal.x}, ${out.normal.y}, ${out.normal.z})`,
      );
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - out.far) < 1e-12, `flip=${flip}: witnessed=${witnessed} vs far=${out.far}`);
    }
  });

  test("brackets a 5 um thin through-cut (d = 1e-5, chord = sqrt(2)*d) without stepping over the crossing", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Slicing edge x + z = 0.5 - 1e-5: deepest interior point is 5 um inside, interior chord sqrt(2)*1e-5 m.
    const v0: readonly [number, number, number] = [0.47999, 0, 0.02];
    const v1: readonly [number, number, number] = [0.57999, 0, -0.08];
    const v2: readonly [number, number, number] = [0.56, 0.06, 0.04];

    const bary: Float64Array = new Float64Array(3);
    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(v0[0], v0[1], v0[2], v2[0], v2[1], v2[2], v1[0], v1[1], v1[2])
        : Float64Array.of(v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: thin cut must hit`);
      assert.ok(out.far < -4.5e-6, `flip=${flip}: expected deepest witness near -5e-6, got ${out.far}`);
      assert.ok(out.far >= -5.0001e-6, `flip=${flip}: depth ${out.far} cannot exceed true -5e-6`);

      AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
        out.pointA.x,
        out.pointA.y,
        out.pointA.z,
        v0[0],
        v0[1],
        v0[2],
        v1[0],
        v1[1],
        v1[2],
        v2[0],
        v2[1],
        v2[2],
        bary,
      );
      const px: number = bary[0]! * v0[0] + bary[1]! * v1[0] + bary[2]! * v2[0];
      const py: number = bary[0]! * v0[1] + bary[1]! * v1[1] + bary[2]! * v2[1];
      const pz: number = bary[0]! * v0[2] + bary[1]! * v1[2] + bary[2]! * v2[2];
      assert.ok(
        Math.hypot(out.pointA.x - px, out.pointA.y - py, out.pointA.z - pz) < 1e-12,
        `flip=${flip}: pointA must lie on triangle A`,
      );
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - out.far) < 1e-12, `flip=${flip}: witnessed=${witnessed} vs far=${out.far}`);
      assert.ok(out.near <= out.far + 1e-12, `flip=${flip}: near=${out.near} > far=${out.far}`);
    }
  });

  test("does not let a shallow corner (0.01 m) mask deeper interior facet penetration (>= 0.245 m) on a closed box", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Corner 0 is 0.01 m inside the box, other two corners and centroid are outside,
    // edge midpoints are 0.245 m inside, and the triangle contains the box centre at depth 0.5 m.
    const v0: readonly [number, number, number] = [0.49, 0, -0.5];
    const v1: readonly [number, number, number] = [-1, -0.2, -0.5];
    const v2: readonly [number, number, number] = [-1, 0.2, -0.5];
    const cornerDepth: number = 0.01;
    const bary: Float64Array = new Float64Array(3);

    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(v0[0], v0[1], v0[2], v2[0], v2[1], v2[2], v1[0], v1[1], v1[2])
        : Float64Array.of(v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: must hit`);
      assert.ok(out.far <= -0.245 + 1e-12, `flip=${flip}: expected depth >= 0.245 m, got ${-out.far}`);
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - out.far) < 1e-12, `flip=${flip}: witnessed=${witnessed} vs far=${out.far}`);
      // With a stationary wall and the 0.01 m corner residual already in `left`, extra facet
      // correction `radius - witnessed - cornerDepth` must remain strictly positive (>= 0.235 m).
      assert.ok(-witnessed - cornerDepth >= 0.235 - 1e-12, `flip=${flip}: extra facet depth=${-witnessed - cornerDepth}`);

      AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
        out.pointA.x,
        out.pointA.y,
        out.pointA.z,
        v0[0],
        v0[1],
        v0[2],
        v1[0],
        v1[1],
        v1[2],
        v2[0],
        v2[1],
        v2[2],
        bary,
      );
      const px: number = bary[0]! * v0[0] + bary[1]! * v1[0] + bary[2]! * v2[0];
      const py: number = bary[0]! * v0[1] + bary[1]! * v1[1] + bary[2]! * v2[1];
      const pz: number = bary[0]! * v0[2] + bary[1]! * v1[2] + bary[2]! * v2[2];
      assert.ok(
        Math.hypot(out.pointA.x - px, out.pointA.y - py, out.pointA.z - pz) < 1e-12,
        `flip=${flip}: pointA must lie on triangle A`,
      );
    }
  });

  test("detects an embedded triangle in a disconnected open mesh in both triangle orders and query directions", (): void => {
    const buildDisconnected = (embeddedFirst: boolean): IAutoMovieRigSolidMesh => {
      const outside = [2, 0, -0.5, 2, 0.1, -0.5, 2, 0, -0.4];
      const inside = [0, 0, -0.5, 0, 0.1, -0.5, 0, 0, -0.4];
      const positions: number[] = embeddedFirst ? [...inside, ...outside] : [...outside, ...inside];
      return {
        kind: "mesh",
        id: embeddedFirst ? "inside-first" : "outside-first",
        material: "cloth",
        closed: false,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        positions: Float64Array.from(positions),
        indices: Uint32Array.of(0, 1, 2, 3, 4, 5),
      };
    };

    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const depthsAtoB: number[] = [];
    const depthsBtoA: number[] = [];
    for (const embeddedFirst of [false, true] as const) {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [buildDisconnected(embeddedFirst)] },
          { parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] },
        ],
      });
      assert.ok(prepared.success);
      const openSolids = gatherClearanceSolids(prepared.value, 0, 1e-4);
      const boxSolids = gatherClearanceSolids(prepared.value, 1, 1e-4);
      const openSurface: IClearanceSurface = openSolids[0] as IClearanceSurface;
      const boxSurface: IClearanceSurface = boxSolids[0] as IClearanceSurface;
      const work = createClearanceWorkspace([...openSolids, ...boxSolids]);

      const outAB = createClearanceReadout();
      const hitAB: boolean = readSurfaceDistance("apart", openSurface, 0, boxSurface, 7, places, 0.01, work, outAB);
      assert.equal(hitAB, true, `embeddedFirst=${embeddedFirst} A->B must detect embedded triangle`);
      assert.ok(outAB.far <= -0.4 + 1e-9, `embeddedFirst=${embeddedFirst} A->B far=${outAB.far}`);
      depthsAtoB.push(outAB.far);

      const outBA = createClearanceReadout();
      const hitBA: boolean = readSurfaceDistance("apart", boxSurface, 7, openSurface, 0, places, 0.01, work, outBA);
      assert.equal(hitBA, true, `embeddedFirst=${embeddedFirst} B->A must detect embedded triangle`);
      assert.ok(outBA.far <= -0.4 + 1e-9, `embeddedFirst=${embeddedFirst} B->A far=${outBA.far}`);
      depthsBtoA.push(outBA.far);
    }
    assert.ok(Math.abs(depthsAtoB[0]! - depthsAtoB[1]!) < 1e-12, `order mismatch A->B: ${depthsAtoB}`);
    assert.ok(Math.abs(depthsBtoA[0]! - depthsBtoA[1]!) < 1e-12, `order mismatch B->A: ${depthsBtoA}`);
  });

  test.each([32, 64, 128])("asks for the side of a surface once for each part that hangs together: %i sides", (sides): void => {
    const stick = (id: string, radius: number, x: number, z: number): IAutoMovieRigSolidMesh => {
      const { positions, ...rest } = closedCylinder(radius, 0.05, sides);
      return { ...rest, id, positions: Float64Array.from(positions, (value, at) => value + [x, 0, z][at % 3]!) };
    };
    const place = (solid: IAutoMovieRigSolidMesh): IClearanceSurface => {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [{ parent: -1, line: null, solids: [solid] }] });
      assert.ok(prepared.success);
      return gatherClearanceSolids(prepared.value, 0, 1e-4)[0] as IClearanceSurface;
    };
    let rays: number = 0;
    const wall: IClearanceSurface = place(stick("wall", 0.2, 0, 0));
    const counted: IClearanceSurface = {
      ...wall,
      holds: (...given): boolean => {
        ++rays;
        return wall.holds(...given);
      },
    };
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const read = (x: number, z: number): number => {
      rays = 0;
      const thin: IClearanceSurface = place(stick("thin", 0.01, x, z));
      const out = createClearanceReadout();
      const isNear: boolean = readSurfaceDistance("apart", thin, 0, counted, 7, places, 0.1, createClearanceWorkspace([thin, counted]), out);
      assert.equal(isNear, true);
      return out.far;
    };
    // The stick stands 0.03 m beside the wall, where the box of the wall holds none of its corners.
    const beside: number = read(0.24, 0);
    assert.ok(Math.abs(beside - 0.03) < 0.002, `${beside}`);
    assert.equal(rays, 0);
    // On the diagonal the box of the wall holds the whole stick, so only a ray tells on which side it stands.
    const diagonal: number = read(0.165, 0.165);
    assert.ok(Math.abs(diagonal - (0.165 * Math.SQRT2 - 0.21)) < 0.002, `${diagonal}`);
    assert.ok(rays >= 1 && rays <= 2, `${rays} rays for one part`);
  });

  test("the depth of a cut is refined no further than it is asked", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    let rays: number = 0;
    const counted: IClearanceSurface = {
      ...surface,
      holds: (...given): boolean => {
        ++rays;
        return surface.holds(...given);
      },
    };
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    // Cuts over an edge as above, 3 mm and 5 um deep.
    const [deepCut, thinCut] = [0.474, 0.47999].map((x): IClearanceConvex => ({
      type: "convex",
      solid: TRIANGLE_SOLID,
      corners: packTriangle(Float64Array.of(x, 0, 0.02, x + 0.1, 0, -0.08, 0.56, 0.06, 0.04), 0),
      spread: 0,
    })) as [IClearanceConvex, IClearanceConvex];
    const read = (tri: IClearanceConvex, tolerance?: number): readonly [number, number] => {
      rays = 0;
      const out = createClearanceReadout();
      assert.ok(readSurfaceDistance("apart", tri, 0, counted, 7, places, 0.05, createClearanceWorkspace(solids), out, {
        refineNear: false, ...(tolerance !== undefined && { tolerance }),
      }));
      return [out.far, rays];
    };
    for (const tri of [deepCut, thinCut]) {
      const [deep, all] = read(tri);
      let least: number = all;
      for (const tolerance of [1e-5, 1e-4, 1e-3]) {
        const [far, some] = read(tri, tolerance);
        assert.ok(far >= deep && far <= deep + tolerance, `${far} instead of ${deep} within ${tolerance}`);
        assert.ok(some <= least, `${some} rays at ${tolerance} m and ${least} at a finer one`);
        least = some;
      }
      // A cut thinner than what is asked is not bracketed down to its own width.
      if (tri === thinCut) assert.ok(least <= all - 5, `${least} rays of ${all}`);
    }
  });

  test("outsideProven skips ray-parity holds on non-cutting triangles and refineNear=false skips moveOut with bit-exact witness parity", (): void => {
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedCylinder(0.1, 0.2, 24)] }],
    });
    assert.ok(prepared.success);
    const baseSolids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const baseSurface: IClearanceSurface = baseSolids[0] as IClearanceSurface;

    let fullHoldsCalls: number = 0;
    let fastHoldsCalls: number = 0;
    const countedFull: IClearanceSurface = {
      ...baseSurface,
      holds: (tree, x, y, z): boolean => {
        ++fullHoldsCalls;
        return baseSurface.holds(tree, x, y, z);
      },
    };
    const countedFast: IClearanceSurface = {
      ...baseSurface,
      holds: (tree, x, y, z): boolean => {
        ++fastHoldsCalls;
        return baseSurface.holds(tree, x, y, z);
      },
    };

    // 1. Non-cutting triangle strictly outside the cylinder: outsideProven skips holds() completely with bit-exact parity.
    const outsideTri: IClearanceConvex = {
      type: "convex",
      solid: TRIANGLE_SOLID,
      corners: packTriangle(Float64Array.of(0.105, -0.02, -0.02, 0.105, 0.02, -0.02, 0.105, 0, 0.02), 0),
      spread: 0,
    };
    const workFull = createClearanceWorkspace([countedFull]);
    const workFast = createClearanceWorkspace([countedFast]);
    const outFull = createClearanceReadout();
    const outFast = createClearanceReadout();
    const hitFull: boolean = readSurfaceDistance("apart", outsideTri, 0, countedFull, 7, places, 0.02, workFull, outFull);
    const hitFast: boolean = readSurfaceDistance("apart", outsideTri, 0, countedFast, 7, places, 0.02, workFast, outFast, {
      outsideProven: true,
      refineNear: false,
    });
    assert.equal(hitFast, hitFull);
    assert.ok(fullHoldsCalls > 0);
    assert.equal(fastHoldsCalls, 0, "outsideProven must skip ray-parity holds() on non-cutting outside triangles");
    assert.equal(Object.is(outFast.near, outFull.near), true);
    assert.equal(Object.is(outFast.far, outFull.far), true);
    assert.equal(Object.is(outFast.pointA.x, outFull.pointA.x), true);
    assert.equal(Object.is(outFast.pointB.x, outFull.pointB.x), true);
    assert.equal(Object.is(outFast.normal.x, outFull.normal.x), true);
    assert.deepEqual(outFast.pointA, outFull.pointA);
    assert.deepEqual(outFast.pointB, outFull.pointB);
    assert.deepEqual(outFast.normal, outFull.normal);

    // 2. Cutting triangle bridging across the cylinder: refineNear=false skips moveOut while keeping bit-exact witness.
    fullHoldsCalls = 0;
    fastHoldsCalls = 0;
    const cuttingTri: IClearanceConvex = {
      type: "convex",
      solid: TRIANGLE_SOLID,
      corners: packTriangle(Float64Array.of(0.095, -0.02, -0.06, 0.095, 0.02, -0.06, 0.095, 0, 0.06), 0),
      spread: 0,
    };
    const cutFull: boolean = readSurfaceDistance("apart", cuttingTri, 0, countedFull, 7, places, 0.02, workFull, outFull);
    const cutFast: boolean = readSurfaceDistance("apart", cuttingTri, 0, countedFast, 7, places, 0.02, workFast, outFast, {
      outsideProven: true,
      refineNear: false,
    });
    assert.equal(cutFast, cutFull);
    assert.ok(cutFast);
    assert.ok(fastHoldsCalls < fullHoldsCalls, `refineNear=false must skip moveOut holds (${fastHoldsCalls} < ${fullHoldsCalls})`);
    assert.ok(outFast.near <= outFast.far, "refineNear=false must preserve conservative lower bound");
    assert.equal(outFast.exhausted, true, "refineNear=false must mark unrefined lower bound as exhausted");
    assert.equal(Object.is(outFast.far, outFull.far), true);
    assert.equal(Object.is(outFast.pointA.x, outFull.pointA.x), true);
    assert.equal(Object.is(outFast.pointA.y, outFull.pointA.y), true);
    assert.equal(Object.is(outFast.pointA.z, outFull.pointA.z), true);
    assert.equal(Object.is(outFast.pointB.x, outFull.pointB.x), true);
    assert.equal(Object.is(outFast.pointB.y, outFull.pointB.y), true);
    assert.equal(Object.is(outFast.pointB.z, outFull.pointB.z), true);
    assert.equal(Object.is(outFast.normal.x, outFull.normal.x), true);
    assert.equal(Object.is(outFast.normal.y, outFull.normal.y), true);
    assert.equal(Object.is(outFast.normal.z, outFull.normal.z), true);
  });
});
