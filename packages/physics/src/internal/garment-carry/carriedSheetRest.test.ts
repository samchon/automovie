import { AutoMovieGeometryMath, AutoMovieGeometryMeshCrossingQuery, AutoMovieGeometryMeshFollow } from "@automovie/geometry";
import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { raiseObstacles } from "../garment-wear/raiseObstacles";
import { readGarmentNear } from "../garment-wear/readGarmentNear";
import { requestGarment } from "../garment-wear/requestGarment";
import { prepareLoose } from "../loose-simulation/prepareLoose";
import { settleLoose } from "../loose-simulation/settleLoose";
import { SIDES, finger, tube } from "../test/bentTube";
import { measureGarmentStretch } from "./measureGarmentStretch";
import { prepareGarmentFaceLimit } from "./prepareGarmentFaceLimit";
import { prepareGarmentTouch } from "./prepareGarmentTouch";
import { readSheetLattice } from "./readSheetLattice";

test.each(["mesh", "fixed"])("the one solver of sheets brings a sleeve to rest on a finger that has bent twice (%s)", (spacing): void => {
  const [straight, bent, sleeve] = [finger(false), finger(true), tube(0.01, 2, 28, false)];
  // Keep the original starting shape and its work limit alongside the support-derived binding.
  const lattice = spacing === "mesh"
    ? readSheetLattice(straight)
    : { cell: 0.022, detour: 0.004, home: 0.05 };
  const follow = AutoMovieGeometryMeshFollow.prepare(straight, undefined, undefined, lattice);
  assert.ok(follow.success);
  const carry = follow.value(sleeve.positions);
  assert.ok(carry.success);
  const begin: Float64Array = new Float64Array(sleeve.positions.length);
  carry.value(bent.positions, begin);

  const [clearance, thickness]: [number, number] = [0.001, 0.0005];
  const cloth: IAutoMovieRigLooseSheet = {
    type: "sheet", id: "sleeve", material: "cloth", thickness, density: 0.2,
    stretch: 400, across: 400, shear: 40, bend: 1e-6, damping: 0, fixed: [],
    triangles: Uint32Array.from(sleeve.indices),
    flat: Float64Array.from(sleeve.flat.flatMap(({ x, y }) => [x, y])),
    rest: begin,
  };
  const request = requestGarment(cloth, thickness, raiseObstacles([{ ...bent, clearance }], thickness), [], [], { x: 0, y: 0, z: 0 }, 0.5);
  // Cloth rubs on what carries it. Without that a sleeve that fits loosely creeps along the finger until nothing draws it.
  const props = { ...request, contacts: request.contacts.map((one) => ({ ...one, response: { type: "meets", friction: 0.5, restitution: 0 } as const })) };
  const report = createFindingReport("sleeve");
  const budget = { left: props.most };
  const { state: { places }, rests } = settleLoose(prepareLoose(report, props), budget, true);

  const touch = prepareGarmentTouch(AutoMovieGeometryMeshFollow.prepareSheet(bent.indices, bent.positions.length / 3), bent.positions);
  const place: Float64Array = new Float64Array(8);
  const gaps: readonly number[] = Array.from({ length: places.length / 3 }, (_, point) =>
    touch.any(places[3 * point]!, places[3 * point + 1]!, places[3 * point + 2]!, 0.01, place));
  const middle = (ring: number, axis: number): number =>
    Array.from({ length: SIDES }, (_, side) => places[3 * (ring * SIDES + side) + axis]! / SIDES).reduce((a, b) => a + b);
  const [x, y] = [middle(26, 0) - middle(23, 0), middle(26, 1) - middle(23, 1)];
  const turn: number = 130 * Math.PI / 180;
  const along: number = (x * AutoMovieGeometryMath.cos(turn) + y * AutoMovieGeometryMath.sin(turn)) / AutoMovieGeometryMath.hypot(x, y);
  const { crossings } = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(places), indices: sleeve.indices, normals: null, uvs: null, skin: null,
  })(places);
  /** The most that a face is drawn out over its flat pattern. */
  const drawnIn = (points: Float64Array): number => Math.max(...Array.from({ length: sleeve.indices.length / 3 }, (_, face) => {
    const [a, b, c] = [3 * face, 3 * face + 1, 3 * face + 2];
    const limit = prepareGarmentFaceLimit(
      sleeve.positions, [sleeve.indices[a]!, sleeve.indices[b]!, sleeve.indices[c]!],
      [sleeve.flat[a]!, sleeve.flat[b]!, sleeve.flat[c]!], 0,
    );
    return limit ? measureGarmentStretch(points, limit).most - 1 : 0;
  }));
  const [before, after]: [number, number] = [drawnIn(begin), drawnIn(places)];
  const work: number = props.most - budget.left;
  const detail: string = JSON.stringify({ before, after, least: Math.min(...gaps), most: Math.max(...gaps), along, work });
  assert.equal(rests, true, detail);
  assert.deepEqual(report.findings, []);
  assert.ok(Math.min(...gaps) >= clearance - readGarmentNear(thickness), detail);
  assert.equal(crossings.length, 0, detail);
  // The end of the sleeve still points along the last bone, and the cloth has given back what the skin drew out of it.
  // How far it folds away from the inner side of a bend is its own to choose.
  assert.ok(along > AutoMovieGeometryMath.cos(10 * Math.PI / 180), detail);
  assert.ok(after < before, detail);
  // 4.56e9 operations. Steps that leave contacts unsettled take 3.70e9, but let a sheet through itself. Those that begin
  // again in a shorter time that shortens nothing, and turn with equations from before many contacts changed, take 9.65e9.
  assert.ok(work < 5e9, detail);
  assert.ok(work > 0 && budget.left >= 0, detail);
  assert.ok(places.every(Number.isFinite), detail);
  assert.ok(gaps.some((gap) => Number.isFinite(gap)), detail);
});
