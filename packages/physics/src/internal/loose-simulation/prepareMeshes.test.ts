import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { requestGarment } from "../garment-wear/requestGarment";
import { prepareLoose } from "./prepareLoose";

test("two squares of one sheet that lie apart are two pieces, with the area of their triangles at their corners", (): void => {
  const side = 0.1;
  const corners = [[0, 0], [side, 0], [0, side], [side, side]] as const;
  const triangles = [0, 1, 2, 1, 3, 2];
  const cloth: IAutoMovieRigLooseSheet = {
    type: "sheet", id: "cloth", material: "cloth", thickness: 0.001, density: 0.2,
    stretch: 400, across: 220, shear: 40, bend: 0.00002, damping: 0.5,
    triangles: Uint32Array.from([...triangles, ...triangles.map((point) => 4 + point)]),
    flat: Float64Array.from([0, 1].flatMap(() => triangles.flatMap((point) => corners[point]!))),
    rest: Float64Array.from([0, 3 * side].flatMap((away) => corners.flatMap(([x, y]) => [x + away, y, 0]))),
    fixed: [],
  };
  const report = createFindingReport("squares");
  const { meshes } = prepareLoose(report, requestGarment(cloth, 0.001, [], [], [], { x: 0, y: -9.81, z: 0 }, 0.5));
  assert.ok(meshes);
  assert.deepEqual([meshes.sheets.length, meshes.volumes.length], [1, 0]);
  assert.deepEqual([...meshes.facets], [...cloth.triangles]);
  assert.deepEqual([...meshes.points], [0, 1, 2, 3, 4, 5, 6, 7]);

  // The two triangles of a square share the corners 1 and 2, and each gives a third of its area to each corner.
  const third: number = (side * side) / 6;
  for (const [point, area] of meshes.areas.entries())
    assert.ok(Math.abs(area - ([1, 2].includes(point % 4) ? 2 : 1) * third) < 1e-15, `${point}: ${area}`);

  // Each side once, and no side between the squares.
  const sides = Array.from({ length: meshes.edges.length / 2 }, (_, i) => [...meshes.edges.subarray(2 * i, 2 * i + 2)].join());
  assert.deepEqual(sides.sort(), ["0,1", "0,2", "1,2", "1,3", "2,3", "4,5", "4,6", "5,6", "5,7", "6,7"]);

  assert.deepEqual(meshes.groups.map(({ points, damping }) => [[...points].sort(), damping]), [[[0, 1, 2, 3], 0.5], [[4, 5, 6, 7], 0.5]]);
  assert.equal(new Set(meshes.components.subarray(0, 4)).size, 1);
  assert.equal(new Set(meshes.components.subarray(4)).size, 1);
  assert.notEqual(meshes.components[0], meshes.components[4]);
});
