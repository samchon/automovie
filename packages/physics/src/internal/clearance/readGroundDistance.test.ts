import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceSolid } from "./IClearanceSolid";
import { clearanceFault } from "./clearanceFault";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { placePoint } from "./placePoint";
import { proofFault } from "./proofFault";
import { readGroundDistance } from "./readGroundDistance";
import { readGroundSpot } from "./readGroundSpot";

const UPRIGHT = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

function gather(solid: IAutoMovieRigSolid): IClearanceSolid {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [{ parent: -1, line: null, solids: [solid] }] });
  assert.ok(prepared.success, prepared.success ? "" : prepared.errors[0]!.reason);
  return gatherClearanceSolids(prepared.value, 0)[0]!;
}

/** A square of four metres with a square hole of one metre in its middle, rising along x. */
const square = (half: number): readonly { readonly x: number; readonly z: number }[] =>
  [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }];
const GROUND = gather({
  kind: "terrain", id: "field", material: "soil",
  ground: { boundary: square(2), holes: [square(0.5)], rule: { kind: "plane", originHeight: 0.25, slopeX: 0.125, slopeZ: 0 } },
} as unknown as IAutoMovieRigSolid) as IClearanceGround;
const BOX = gather({ kind: "box", id: "box", material: "wood", halfExtents: { x: 0.2, y: 0.1, z: 0.3 }, transform: UPRIGHT });
assert.ok(BOX.type === "convex");
const { corners } = BOX;

test.each([0, 1.04])("includes the solid turn over a level face and rim at x=%d", (x) => {
  const cap = gather({
    kind: "capsule", id: "cap", material: "wood", radius: 0.125, halfLength: 1,
    transform: { ...UPRIGHT, rotation: { x: 0, y: 0, z: 0.6, w: 0.8 } },
  });
  assert.ok(cap.type === "convex");
  const level = gather({
    kind: "terrain", id: "field", material: "soil",
    ground: { boundary: square(2), holes: [], rule: { kind: "plane", originHeight: -0.125, slopeX: 0, slopeZ: 0 } },
  } as unknown as IAutoMovieRigSolid) as IClearanceGround;
  const work = createClearanceWorkspace([cap]);
  const places = Float64Array.of(x, 0.28, 0, 0, 0, 0, 1);
  // The axis reaches 1 - 2 * z² below the link, before any rounding.
  const gap = -2161727821137838 * 2 ** -106;
  for (const cutoff of [Infinity, 0]) {
    assert.ok(readGroundDistance(cap.corners, 0, 0, level, places, cutoff, work, work.trial));
    assert.ok(work.trial.near <= gap && work.trial.far >= gap);
    if (x === 0) {
      assert.equal(work.trial.far, gap);
      assert.equal(work.trial.near, gap);
      assert.equal(work.trial.normal.y, -1);
      assert.equal(work.trial.pointB.y, -0.125);
      assert.equal(readGroundDistance(cap.corners, 0, 0, level, places, gap, work, work.trial), false);
    }
  }
});

test.each([8, 16])("resolves only the uncertain ground comparisons over %i poses", (count) => {
  const cap = gather({
    kind: "capsule", id: "cap", material: "wood", radius: 0.125, halfLength: 1,
    transform: { ...UPRIGHT, rotation: { x: 0, y: 0, z: 0.6, w: 0.8 } },
  });
  assert.ok(cap.type === "convex");
  const field = { ...GROUND, height: -0.125, slopeX: 0, steep: 1 };
  const work = createClearanceWorkspace([cap]);
  const core = cap.corners;
  let reads = 0;
  const observed = { ...core, get source() { ++reads; return core.source!; } };
  const places = Float64Array.of(0, 0.28, 0, 0, 0, 0, 1);
  for (const rise of [1, 0, 1]) {
    reads = 0;
    for (let i = 0; i < count; ++i) {
      places[1] = 0.28 + rise;
      places[2] = i / count;
      assert.equal(readGroundDistance(observed, 0, 0, field, places, 0, work, work.trial), rise === 0);
      if (rise === 0) assert.equal(work.trial.far, -2161727821137838 * 2 ** -106);
    }
    assert.equal(reads, rise === 0 ? count : 0);
  }
});

test.each([8, 16])("converts each reached ring once across %i changing plane projections", (count) => {
  const cap = gather({
    kind: "capsule", id: "cap", material: "wood", radius: 0.125, halfLength: 1,
    transform: { ...UPRIGHT, rotation: { x: 0, y: 0, z: 0.6, w: 0.8 } },
  });
  assert.ok(cap.type === "convex");
  const places = Float64Array.of(0, 0.28, 0, 0, 0, 0, 1);
  let reads = 0;
  const rings = GROUND.rings.map((ring) => ring.map((point) => ({
    get x() { ++reads; return point.x; }, y: point.y,
  })));
  const field = { ...GROUND, height: -0.125, slopeX: 0, steep: 1, rings };
  const corners = rings.reduce((sum, ring) => sum + ring.length, 0);
  const shared = createClearanceWorkspace([cap]);
  places[1] = 1.28;
  assert.equal(readGroundDistance(cap.corners, 0, 0, field, places, 0, shared, shared.trial), false);
  assert.equal(reads, 0);
  places[1] = 0.28;
  let retainedReads = 0;
  let freshReads = 0;
  for (let i = 0; i < count; ++i) {
    places[2] = i / count;
    reads = 0;
    assert.ok(readGroundDistance(cap.corners, 0, 0, field, places, 0, shared, shared.trial));
    assert.ok(shared.trial.pointB.z === places[2]);
    retainedReads += reads;
    const fresh = createClearanceWorkspace([cap]);
    reads = 0;
    assert.ok(readGroundDistance(cap.corners, 0, 0, field, places, 0, fresh, fresh.trial));
    freshReads += reads;
    assert.deepEqual(shared.trial, fresh.trial);
  }
  assert.equal(retainedReads, corners);
  assert.equal(freshReads, count * corners);
  const moved = { ...field, rings: rings.map((ring) => ring.map(({ x, y }) => ({ x: x + 4, y }))),
    bounds: [2, -2, 6, 2] as const };
  for (const ground of [moved, field]) {
    const fresh = createClearanceWorkspace([cap]);
    const reported = readGroundDistance(cap.corners, 0, 0, ground, places, Infinity, shared, shared.trial);
    const expected = readGroundDistance(cap.corners, 0, 0, ground, places, Infinity, fresh, fresh.trial);
    assert.equal(reported, expected);
    assert.equal(shared.trial.distance > 0, ground === moved);
    assert.deepEqual(shared.trial, fresh.trial);
  }
});

test("the exact foot must lie on the sloped face outside its hole", () => {
  const tip = gather({
    kind: "hull", id: "tip", material: "wood", points: [{ x: 0, y: -1, z: 0 }],
    transform: { ...UPRIGHT, rotation: { x: 0, y: 0, z: 0.6, w: 0.8 } },
  });
  assert.ok(tip.type === "convex");
  const work = createClearanceWorkspace([tip]);
  // A slope along z keeps the first foot above the hole and the second on the face.
  const field = { ...GROUND, height: 0, slopeX: 0, slopeZ: 0.125 };
  for (const x of [-1, 0]) {
    const places = Float64Array.of(x, 0.28 + 2 ** -50, 0, 0, 0, 0, 1);
    assert.ok(readGroundDistance(tip.corners, 0, 0, field, places, Infinity, work, work.trial));
    if (x === -1) assert.ok(work.trial.near > 0.45);
    else {
      const expected = (2 ** -50 - 2161727821137838 * 2 ** -106) / Math.sqrt(1 + 0.125 ** 2);
      assert.ok(work.trial.near <= expected && expected <= work.trial.far);
      assert.ok(work.trial.far - work.trial.near <= Number.EPSILON * expected);
    }
  }
});

test("distance validation visits each side once and names the first offending pair", (): void => {
  let reads: number = 0;
  const sphere: IAutoMovieRigSolid = {
    get kind(): "sphere" {
      ++reads;
      return "sphere";
    },
    id: "round", material: "stone", transform: UPRIGHT, radius: 1,
  };
  const solids: IAutoMovieRigSolid[] = Array(100).fill(sphere);
  assert.equal(clearanceFault("inside", solids, solids), null);
  assert.equal(reads, 201);
  const ground = GROUND.solid;
  assert.equal(clearanceFault("inside", [sphere, ground], [sphere, ground]), "Solid field is a ground, which has no wall around anything.");
  assert.equal(clearanceFault("inside", [ground], [sphere, ground]), "Solid field is a ground, which stays within nothing.");
  assert.equal(clearanceFault("apart", [sphere, ground], [sphere, ground]), "Solids field and field are both a ground.");
  assert.equal(clearanceFault("inside", [ground], []), null);
  const open: IAutoMovieRigSolid = {
    kind: "mesh", id: "open", material: "stone", closed: false, transform: UPRIGHT,
    positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0), indices: Uint32Array.of(0, 1, 2),
  };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [[open], [sphere]].map((one) => ({ parent: -1, line: null, solids: one })),
  });
  assert.ok(prepared.success);
  const a = prepared.value.links[0]!.solids;
  const b = prepared.value.links[1]!.solids;
  const known = { ...sphere, get radius() {
    ++reads;
    return sphere.radius;
  } };
  reads = 0;
  assert.equal(proofFault(0, Array(100).fill(a[0]), Array(100).fill(known), 0.5), null);
  assert.equal(reads, 100);
  assert.equal(proofFault(0, b, a, 1), "Solid open is an open surface, and round could pass through it and come no nearer than a touch.");
  assert.equal(proofFault(2 ** -56, b, a, 1), null);
});

const placeAt = (x: number, y: number, z: number, turn: number): Float64Array => {
  const { x: a, y: b, z: c, w } = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0.6, y: 0, z: 0.8 })(turn);
  return Float64Array.of(x, y, z, a, b, c, w);
};

/** The least distance of all corners from the ground, each one read against its face and its rims. */
function nearestCorner(places: Float64Array): number {
  const work = createClearanceWorkspace([BOX]);
  const [point, spot] = [new Float64Array(3), new Float64Array(7)];
  let least: number = Infinity;
  for (let at: number = 0; at < 3 * corners.count; at += 3) {
    placePoint(places, 0, corners.vertices, at, point);
    least = Math.min(least, readGroundSpot(GROUND, work, point[0]!, point[1]!, point[2]!, spot) - corners.radius);
  }
  return least;
}

test("a box has the distance of its nearest corner over the face, over a rim, over the hole and beside the ground", (): void => {
  const work = createClearanceWorkspace([BOX]);
  let tightFace: number = 0;
  for (const [x, z] of [[1.2, 1.2], [0.6, 0], [0, 0], [2.1, 0], [3, 1]] as const)
    for (const y of [0.2, 0.5, 1.5])
      for (const turn of [0, 40, 130]) {
        const places: Float64Array = placeAt(x, y, z, turn);
        const least: number = nearestCorner(places);
        assert.ok(readGroundDistance(corners, 0, 0, GROUND, places, Infinity, work, work.trial));
        const { far, near } = work.trial;
        assert.ok(Math.abs(far - least) < 1e-12, `${far} is not ${least} at ${x}, ${y}, ${z}, ${turn}`);
        assert.ok(near <= far);
        assert.ok(near <= least + 1e-12 && far >= least - 1e-12);
        tightFace += Number(far - near <= 1e-12);
        for (const within of [near - 0.01, near + 0.01])
          assert.equal(readGroundDistance(corners, 0, 0, GROUND, places, within, work, work.trial), near < within);
      }
  assert.ok(tightFace > 0);

  // Level ground with identity orientation keeps 1-ulp enclosure on non-dyadic 0.65
  // and exact near === far === 0.625 on dyadic half-extent 0.125.
  const levelGround = gather({
    kind: "terrain", id: "level", material: "soil",
    ground: { boundary: square(2), holes: [], rule: { kind: "plane", originHeight: 0.25, slopeX: 0, slopeZ: 0 } },
  } as unknown as IAutoMovieRigSolid) as IClearanceGround;
  assert.ok(readGroundDistance(corners, 0, 0, levelGround, Float64Array.of(0, 1, 0, 0, 0, 0, 1), Infinity, work, work.trial));
  assert.ok(work.trial.near <= 0.65 && work.trial.far >= 0.65 && work.trial.far - work.trial.near <= Number.EPSILON);
  const dyadicBox = gather({
    kind: "box", id: "dyadic", material: "wood",
    halfExtents: { x: 0.25, y: 0.125, z: 0.25 }, transform: UPRIGHT,
  });
  assert.ok(dyadicBox.type === "convex");
  const dyadicWork = createClearanceWorkspace([dyadicBox]);
  assert.ok(readGroundDistance(dyadicBox.corners, 0, 0, levelGround, Float64Array.of(0, 1, 0, 0, 0, 0, 1), Infinity, dyadicWork, dyadicWork.trial));
  assert.equal(dyadicWork.trial.near, 0.625);
  assert.equal(dyadicWork.trial.far, 0.625);

  // Finite terrain rim at Y = 2^54: sphere radius 1/8, link origin (1, 2^54, 0), local centre (0, -1, 0),
  // horizontal patch ending at x = 0 with height 2^54 - 2 -> true rim clearance sqrt(2) - 1/8 ≈ 1.2892 m
  // (rounded world Y would give sqrt(5) - 1/8 ≈ 2.111 m and falsely clear a 1.5 m gap).
  const baseY: number = 2 ** 54;
  const highPatch = gather({
    kind: "terrain", id: "high-rim", material: "soil",
    ground: {
      boundary: [{ x: -4, z: -2 }, { x: 0, z: -2 }, { x: 0, z: 2 }, { x: -4, z: 2 }],
      holes: [],
      rule: { kind: "plane", originHeight: baseY - 2, slopeX: 0, slopeZ: 0 },
    },
  } as unknown as IAutoMovieRigSolid) as IClearanceGround;
  const offsetBall = gather({
    kind: "sphere", id: "rim-ball", material: "wood", radius: 0.125,
    transform: { position: { x: 0, y: -1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  assert.ok(offsetBall.type === "convex");
  const rimWork = createClearanceWorkspace([offsetBall]);
  const rimPlaces = Float64Array.of(1, baseY, 0, 0, 0, 0, 1);
  const trueRimDist: number = Math.SQRT2 - 0.125;
  assert.equal(
    readGroundDistance(offsetBall.corners, 0, 0, highPatch, rimPlaces, 1.5, rimWork, rimWork.trial),
    true,
  );
  assert.ok(rimWork.trial.near <= trueRimDist && rimWork.trial.far >= trueRimDist);
  assert.ok(rimWork.trial.far - rimWork.trial.near < 1e-11);
  assert.equal(
    readGroundDistance(offsetBall.corners, 0, 0, highPatch, rimPlaces, 1.0, rimWork, rimWork.trial),
    false,
  );

  // Long finite terrain edge (0327f46a): level patch X in [-4, 0], Z in [0, 2^512], radius-1/8
  // sphere at (1, 1, 2^511) has true clearance sqrt(2) - 1/8 ≈ 1.2892 m; scaled wall projection
  // never overflows squared edge lengths and never falsely clears a 1.5 m requirement.
  const longPatch = gather({
    kind: "terrain", id: "long-edge", material: "soil",
    ground: {
      boundary: [
        { x: -4, z: 0 },
        { x: 0, z: 0 },
        { x: 0, z: 2 ** 512 },
        { x: -4, z: 2 ** 512 },
      ],
      holes: [],
      rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
    },
  } as unknown as IAutoMovieRigSolid) as IClearanceGround;
  const unitBall = gather({
    kind: "sphere", id: "long-ball", material: "wood", radius: 0.125,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  assert.ok(unitBall.type === "convex");
  const longWork = createClearanceWorkspace([unitBall]);
  const longPlaces = Float64Array.of(1, 1, 2 ** 511, 0, 0, 0, 1);
  assert.equal(
    readGroundDistance(unitBall.corners, 0, 0, longPatch, longPlaces, 1.5, longWork, longWork.trial),
    true,
  );
  assert.ok(longWork.trial.near <= trueRimDist && longWork.trial.far >= trueRimDist);
  assert.ok(longWork.trial.far - longWork.trial.near < 1e-11);
  assert.equal(
    readGroundDistance(unitBall.corners, 0, 0, longPatch, longPlaces, 1.0, longWork, longWork.trial),
    false,
  );

  // Upright capsule centred locally at Y = 2^54 with halfLength = 1, radius = 1/8 over ground
  // at Y = 2^54 - 2 (0327f46a): preserves local extent through preparation and planeOffset
  // (clearance 0.875 m, never collapsed to 1.875 m).
  const highCapsule = gather({
    kind: "capsule", id: "high-cap", material: "wood", radius: 0.125, halfLength: 1,
    transform: { position: { x: 0, y: baseY, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  assert.ok(highCapsule.type === "convex");
  assert.ok(highCapsule.corners.reach >= 1.125);
  const highFace = gather({
    kind: "terrain", id: "high-face", material: "soil",
    ground: {
      boundary: square(2),
      holes: [],
      rule: { kind: "plane", originHeight: baseY - 2, slopeX: 0, slopeZ: 0 },
    },
  } as unknown as IAutoMovieRigSolid) as IClearanceGround;
  const capWork = createClearanceWorkspace([highCapsule]);
  const capPlaces = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  assert.equal(
    readGroundDistance(highCapsule.corners, 0, 0, highFace, capPlaces, 1.0, capWork, capWork.trial),
    true,
  );
  assert.ok(capWork.trial.near <= 0.875 && capWork.trial.far >= 0.875);
  assert.ok(capWork.trial.far - capWork.trial.near <= 1e-12);
  assert.equal(
    readGroundDistance(highCapsule.corners, 0, 0, highFace, capPlaces, 0.5, capWork, capWork.trial),
    false,
  );
});

test("the rims are read for one corner where the ground lies below it, and for all where a rim passes under the box", (): void => {
  let rims: number = 0;
  const counted: IClearanceGround = { ...GROUND, get rings(): IClearanceGround["rings"] {
    ++rims;
    return GROUND.rings;
  } };
  const work = createClearanceWorkspace([BOX]);
  const read = (x: number, y: number, within: number): number => {
    rims = 0;
    readGroundDistance(corners, 0, 0, counted, placeAt(x, y, 0, 0), within, work, work.trial);
    return rims;
  };
  assert.equal(read(1.2, 1, Infinity), 1);
  // Its lower corners stand over the hole.
  assert.ok(read(0.1, 1, Infinity) >= corners.count);
  // Too high for the limit, so no rim is asked at all.
  assert.equal(read(1.2, 3, 0.5), 0);
});

test("readGroundSpot returns immediately for points above the face without scanning N or 2N boundary edges", (): void => {
  for (const sides of [16, 32]) {
    const boundary = Array.from({ length: sides }, (_, i) => {
      const a: number = (2 * Math.PI * i) / sides;
      return { x: 5 * AutoMovieGeometryMath.cos(a), z: 5 * AutoMovieGeometryMath.sin(a) };
    });
    const ground = gather({
      kind: "terrain",
      id: `poly${sides}`,
      material: "soil",
      ground: {
        boundary,
        holes: [],
        rule: { kind: "plane", originHeight: 0.25, slopeX: 0, slopeZ: 0 },
      },
    } as unknown as IAutoMovieRigSolid) as IClearanceGround;
    let cornerReads: number = 0;
    const trackedRings = ground.rings.map(
      (ring) =>
        new Proxy(ring, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++cornerReads;
            return Reflect.get(target, prop, target);
          },
        }),
    );
    const counted: IClearanceGround = { ...ground, rings: trackedRings };
    const spot: Float64Array = new Float64Array(7);

    const work = createClearanceWorkspace([]);
    cornerReads = 0;
    const aboveDist: number = readGroundSpot(counted, work, 0.5, 1.25, -0.3, spot);
    const aboveReads: number = cornerReads;
    assert.equal(work.groundWalls, undefined);
    assert.ok(Math.abs(aboveDist - 1.0) < 1e-12);
    assert.deepEqual([spot[4], spot[5], spot[6]], [0, -1, 0]);

    cornerReads = 0;
    const belowDist: number = readGroundSpot(counted, work, 4.9, -2.0, 0, spot);
    const belowReads: number = cornerReads;
    // Near the r = 5 rim at x = 4.9, distance to vertical wall (0.1 m) is much closer than depth 2.25 m.
    assert.ok(Math.abs(belowDist - -0.1) < 0.05, `expected near -0.1, got ${belowDist}`);
    assert.ok(
      belowReads > aboveReads + sides,
      `sides=${sides}: below-face must scan wall edges (${belowReads}) whereas above-face skips them (${aboveReads})`,
    );
  }
});

test("readGroundDistance collapses single-corner queries to one spot and folds wall edges with bit-exact parity at N=16 and 32", (): void => {
  const sphere = gather({
    kind: "sphere",
    id: "unit-ball",
    material: "wood",
    radius: 0.15,
    transform: UPRIGHT,
  });
  assert.ok(sphere.type === "convex");
  const sphereWork = createClearanceWorkspace([sphere]);
  const boxWork = createClearanceWorkspace([BOX]);

  // 1. Single-corner sphere over hole, rim, and below ground reads ground rings strictly once (down from 3).
  let rims: number = 0;
  const countedGround: IClearanceGround = {
    ...GROUND,
    get rings(): IClearanceGround["rings"] {
      ++rims;
      return GROUND.rings;
    },
  };
  for (const [x, y, z] of [[0.1, 0.5, 0.1], [2.2, 0.5, 0], [1.2, -0.5, 1.2], [1.2, 1.5, 1.2]] as const) {
    rims = 0;
    const places: Float64Array = placeAt(x, y, z, 35);
    assert.ok(readGroundDistance(sphere.corners, 0, 0, countedGround, places, Infinity, sphereWork, sphereWork.trial));
    assert.equal(rims, 1, `sphere at (${x},${y},${z}) must read rings once, got ${rims}`);
  }
  // Multi-corner box over hole reuses lowest spot (count + 1 = 9 reads, down from 10).
  rims = 0;
  assert.ok(readGroundDistance(corners, 0, 0, countedGround, placeAt(0.1, 1, 0, 0), Infinity, boxWork, boxWork.trial));
  assert.equal(rims, corners.count + 1);

  // 2. Folded wall edges + bounds2D reject + wall pruning preserve bit-exact parity vs fresh workspaces at sides = 16, 32.
  for (const sides of [16, 32]) {
    const boundary = Array.from({ length: sides }, (_, i) => {
      const a: number = (2 * Math.PI * i) / sides;
      return { x: 5 * AutoMovieGeometryMath.cos(a), z: 5 * AutoMovieGeometryMath.sin(a) };
    });
    const hole = Array.from({ length: 8 }, (_, i) => {
      const a: number = (2 * Math.PI * i) / 8;
      return { x: 0.8 * AutoMovieGeometryMath.cos(a), z: 0.8 * AutoMovieGeometryMath.sin(a) };
    });
    for (const sloped of [false, true]) {
      const packed = gather({
        kind: "terrain",
        id: `poly-${sides}-${sloped ? "s" : "l"}`,
        material: "soil",
        ground: {
          boundary,
          holes: [hole],
          rule: {
            kind: "plane",
            originHeight: 0.25,
            slopeX: sloped ? 0.125 : 0,
            slopeZ: sloped ? -0.0625 : 0,
          },
        },
      } as unknown as IAutoMovieRigSolid) as IClearanceGround;
      const warm = createClearanceWorkspace([BOX]);
      const testPoses: readonly Float64Array[] = [
        placeAt(0.1, 0.5, 0.1, 20),
        placeAt(5.1, 0.5, 0.2, 40),
        placeAt(4.8, -0.5, 0.1, 0),
        placeAt(7.5, -0.5, 0, 15),
        placeAt(2.0, 1.5, 0, 0),
      ];
      // Warm lazy folded edge cache on first query, then compare bit-for-bit and count warm hypot calls.
      readGroundDistance(sphere.corners, 0, 0, packed, testPoses[0]!, Infinity, warm, warm.trial);
      let packedHypots: number = 0;
      let uncachedHypots: number = 0;
      const hypotSpy = vi.spyOn(AutoMovieGeometryMath, "hypot");
      try {
        for (const p of testPoses) {
          const wA = warm;
          const wB = createClearanceWorkspace([BOX]);
          const beforeA: number = hypotSpy.mock.calls.length;
          const hitA: boolean = readGroundDistance(corners, 0, 0, packed, p, Infinity, wA, wA.trial);
          packedHypots += hypotSpy.mock.calls.length - beforeA;
          const beforeB: number = hypotSpy.mock.calls.length;
          const hitB: boolean = readGroundDistance(corners, 0, 0, packed, p, Infinity, wB, wB.trial);
          uncachedHypots += hypotSpy.mock.calls.length - beforeB;
          assert.equal(hitA, hitB);
          assert.equal(Object.is(wA.trial.near, wB.trial.near), true);
          assert.equal(Object.is(wA.trial.far, wB.trial.far), true);
          assert.deepEqual(wA.trial.pointA, wB.trial.pointA);
          assert.deepEqual(wA.trial.pointB, wB.trial.pointB);
          assert.deepEqual(wA.trial.normal, wB.trial.normal);
        }
      } finally {
        hypotSpy.mockRestore();
      }
      assert.ok(
        packedHypots < uncachedHypots,
        `sides=${sides} sloped=${sloped}: folded edges (${packedHypots}) must use strictly fewer hypot calls than uncached (${uncachedHypots})`,
      );
    }
  }
});
