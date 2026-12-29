import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceSolid } from "./IClearanceSolid";
import { clearanceFault } from "./clearanceFault";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { placePoint } from "./placePoint";
import { prepareClearancePart } from "./prepareClearancePart";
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
  const a = { ...prepareClearancePart(prepared.value, 0, 0.01), spins: false };
  const b = { ...prepareClearancePart(prepared.value, 1, 0.01), spins: false };
  const ball = b.solids[0]!;
  assert.ok(ball.type === "convex");
  const known = { ...ball, get corners() {
    ++reads;
    return ball.corners;
  } };
  const pair = { type: "apart", a: 0, b: 1, gap: 0 } as const;
  reads = 0;
  assert.equal(proofFault(pair, { ...a, solids: Array(100).fill(a.solids[0]) }, { ...b, solids: Array(100).fill(known) }, 0.5), null);
  assert.equal(reads, 100);
  assert.equal(proofFault(pair, b, a, 1), "Solid open is an open surface, and round could pass through it and come no nearer than a touch.");
});

const placeAt = (x: number, y: number, z: number, turn: number): Float64Array => {
  const { x: a, y: b, z: c, w } = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0.6, y: 0, z: 0.8 })(turn);
  return Float64Array.of(x, y, z, a, b, c, w);
};

/** The least distance of all corners from the ground, each one read against its face and its rims. */
function nearestCorner(places: Float64Array): number {
  const [point, spot] = [new Float64Array(3), new Float64Array(7)];
  let least: number = Infinity;
  for (let at: number = 0; at < 3 * corners.count; at += 3) {
    placePoint(places, 0, corners.vertices, at, point);
    least = Math.min(least, readGroundSpot(GROUND, point[0]!, point[1]!, point[2]!, spot) - corners.radius);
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

    // 1. Above the face inside the polygon: reads ring corners ONLY inside holds(foot), ZERO edge-wall loop reads!
    cornerReads = 0;
    const aboveDist: number = readGroundSpot(counted, 0.5, 1.25, -0.3, spot);
    const aboveReads: number = cornerReads;
    assert.ok(Math.abs(aboveDist - 1.0) < 1e-12);
    assert.deepEqual([spot[4], spot[5], spot[6]], [0, -1, 0]);

    // 2. Negative control — below the face (inside solid): MUST scan boundary walls in addition to holds()!
    cornerReads = 0;
    const belowDist: number = readGroundSpot(counted, 4.9, -2.0, 0, spot);
    const belowReads: number = cornerReads;
    // Near the r = 5 rim at x = 4.9, distance to vertical wall (0.1 m) is much closer than depth 2.25 m.
    assert.ok(Math.abs(belowDist - -0.1) < 0.05, `expected near -0.1, got ${belowDist}`);
    assert.ok(
      belowReads > aboveReads + sides,
      `sides=${sides}: below-face must scan wall edges (${belowReads}) whereas above-face skips them (${aboveReads})`,
    );
  }
});
