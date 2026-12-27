import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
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
  let exact: number = 0;
  for (const [x, z] of [[1.2, 1.2], [0.6, 0], [0, 0], [2.1, 0], [3, 1]] as const)
    for (const y of [0.2, 0.5, 1.5])
      for (const turn of [0, 40, 130]) {
        const places: Float64Array = placeAt(x, y, z, turn);
        const least: number = nearestCorner(places);
        assert.ok(readGroundDistance(corners, 0, 0, GROUND, places, Infinity, work, work.trial));
        const { far, near } = work.trial;
        assert.ok(Math.abs(far - least) < 1e-12, `${far} is not ${least} at ${x}, ${y}, ${z}, ${turn}`);
        assert.ok(near <= far);
        exact += Number(near === far);
        for (const within of [near - 0.01, near + 0.01])
          assert.equal(readGroundDistance(corners, 0, 0, GROUND, places, within, work, work.trial), near < within);
      }
  assert.ok(exact > 0);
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
