import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFindingReport } from "../findings/IFindingReport";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseFold } from "./ILooseFold";
import type { ILooseMesh } from "./ILooseMesh";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseSweep } from "./ILooseSweep";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";
import { bendSheet } from "./bendSheet";
import { createMesh } from "./createMesh";
import { prepareSheet } from "./prepareSheet";
import { prepareSheetMatter } from "./prepareSheetMatter";
import { readFabric } from "./readFabric";

test("a flat patch skips bending solves unless its previous bend still exerts a force", (): void => {
  const rest: Float64Array = Float64Array.from(Array.from({ length: 9 }, (_: unknown, i: number): number[] =>
    [(i % 3) / 10, Math.floor(i / 3) / 10, 0],
  ).flat());
  const sheet: IAutoMovieRigLooseSheet = {
    type: "sheet", id: "cloth", fixed: [], rest, material: "linen",
    density: 0.2, thickness: 0.001, stretch: 1000, shear: 500, bend: 1e-5,
    triangles: Uint32Array.from([0, 1, 3, 4].flatMap((i: number): number[] =>
      [i, i + 1, i + 3, i + 1, i + 4, i + 3],
    )),
  };
  const mesh: ILooseMesh = createMesh(sheet);
  const report: IFindingReport = createFindingReport("bending");
  const shape: ILooseSheet = prepareSheet(report, {
    index: 0, part: { body: 0, link: null, loose: 0 }, declared: sheet,
    materials: [{ id: sheet.material, material: null }], first: 0, count: mesh.count,
    radius: sheet.thickness / 2, mesh, rest,
  }, sheet);
  assert.deepEqual(report.findings, []);
  const cells: number[] = Array.from(mesh.parents);
  const length: number = 1 / 960;
  let solves: number = 0;
  let reads: number = 0;
  const folds: ILooseFold[] = shape.folds.map((fold: ILooseFold): ILooseFold => ({
    angle: fold.angle,
    get points(): ILooseFold["points"] {
      ++reads;
      return fold.points;
    },
  }));
  const visits: number = shape.curvatures.reduce((
    count: number, shares: readonly ILooseSheet.ICurvature[],
  ): number => count + shares.length, 0);
  const fabrics: ILooseFabric[] = cells.map((cell: number): ILooseFabric => readFabric(sheet, cell));
  const prepared: IPreparedSheetMatter = prepareSheetMatter({ fabrics }, { ...shape, folds });
  assert.ok(visits > 0);
  assert.equal(reads, visits);
  function bend(previous: number, current: number, retardation: number, first: number = 0, reverse: boolean = false): Float64Array {
    const places: Float64Array = new Float64Array(3 * first + rest.length);
    places.set(rest, 3 * first);
    const before: Float64Array = places.slice();
    places[3 * (first + 4) + 2] = current;
    before[3 * (first + 4) + 2] = previous;
    const lightness: Float64Array = new Float64Array(first + mesh.count).fill(1);
    const now: ILooseSheet = { ...shape, folds, first };
    const material: ILooseFabric[] = fabrics.map((fabric: ILooseFabric): ILooseFabric => ({ ...fabric, retardation }));
    const plan: IPreparedSheetMatter = first === 0 ? prepared : prepareSheetMatter({ fabrics: material }, now);
    const sweep: ILooseSweep = {
      length, places, before, forces: new Float64Array(places.length),
      states: new Float64Array(), inerts: new Float64Array(), thrusts: new Float64Array(), moved: new Float64Array(),
      get lightness(): Float64Array {
        ++solves;
        return lightness;
      },
    };
    solves = 0;
    reads = 0;
    // Each fold still needs its current angle. The local point order is already known.
    bendSheet(sweep, { fabrics: material }, now, reverse ? cells.slice().reverse() : cells, plan.bends!);
    assert.equal(reads, visits);
    if (!solves) assert.deepEqual(places.subarray(3 * first), rest);
    assert.ok(sweep.forces.subarray(0, 3 * first).every((force: number): boolean => force === 0));
    return sweep.forces.slice(3 * first);
  }
  const still: Float64Array = bend(0, 0, length);
  const idle: number = solves;
  assert.ok(still.every((force: number): boolean => force === 0));
  assert.ok(bend(0, 0.01, 0)[3 * 4 + 2]! < 0);
  assert.ok(solves > 0);
  assert.ok(bend(0.01, 0, length)[3 * 4 + 2]! > 0);
  assert.ok(solves > 0);
  assert.equal(idle, 0);
  // A cut can change the offset of the next sheet. Both cell orders must still
  // put the same reactions on the same local points as a fresh preparation.
  for (const reverse of [true, false]) {
    const moved: Float64Array = bend(0, 0.01, length, 3, reverse);
    assert.deepEqual(bend(0, 0.01, length, 0, reverse), moved);
  }
});
