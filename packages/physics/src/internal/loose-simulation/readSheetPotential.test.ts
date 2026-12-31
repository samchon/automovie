import { AutoMovieGeometryGarmentPlacement } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { requestGarment } from "../garment-wear/requestGarment";
import { writeGarmentSheet } from "../garment-wear/writeGarmentSheet";
import { fabric, left, patch, support } from "../test/garmentPatch";
import { prepareLoose } from "./prepareLoose";
import { readSheetPotential } from "./readSheetPotential";

test("stationary sheet forces differentiate the full potential on a stretched and folded patch", (): void => {
  const topology = patch.topology!;
  const start = AutoMovieGeometryGarmentPlacement.placeGarment(topology, patch.placements, support.at, left);
  const cloth = writeGarmentSheet(patch, topology, fabric, start, patch.name, topology.particles, []);
  const request = requestGarment(cloth, fabric.thickness, [], [], [], { x: 0, y: -9.81, z: 0 }, fabric.friction, 0.5);
  const one = prepareLoose(createFindingReport("potential"), request);
  const { sheet } = one.meshes!.sheets[0]!;
  assert.ok(sheet.folds.length > 0);
  const wear = new Float64Array(sheet.mesh.cells.length);
  const gradient = new Float64Array(start.length);
  const scratch = gradient.slice();
  const places = start.slice();
  places[0]! += 0.003;
  places[13]! += 0.008;
  places[14]! -= 0.002;
  readSheetPotential(one, sheet, places, wear, gradient);
  const h: number = 1e-7;
  for (let k: number = 0; k < places.length; ++k) {
    const at: number = places[k]!;
    places[k] = at + h;
    const above = readSheetPotential(one, sheet, places, wear, scratch);
    places[k] = at - h;
    const below = readSheetPotential(one, sheet, places, wear, scratch);
    places[k] = at;
    const derivative: number = (above - below) / (2 * h);
    assert.ok(Math.abs(derivative - gradient[k]!) < 1e-8, `${k} gave ${gradient[k]} for ${derivative}`);
  }
});
