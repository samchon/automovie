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
import type { IPreparedSheetBend } from "./IPreparedSheetBend";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";
import { bendSheet } from "./bendSheet";
import { createMesh } from "./createMesh";
import { divideMesh } from "./divideMesh";
import { prepareSheet } from "./prepareSheet";
import { prepareSheetMatter } from "./prepareSheetMatter";
import { readFabric } from "./readFabric";

test("prepares bend indices once and keeps reactions local across cuts and reversed sweeps", (): void => {
  const sheet: IAutoMovieRigLooseSheet = {
    type: "sheet", id: "cloth", material: "linen", fixed: [], thickness: 0.001,
    density: 0.2, stretch: 1000, shear: 500, bend: 1e-5,
    rest: Float64Array.from(Array.from({ length: 9 }, (_: unknown, i: number): number[] =>
      [(i % 3) / 10, Math.floor(i / 3) / 10, 0],
    ).flat()),
    triangles: Uint32Array.from([0, 1, 3, 4].flatMap((i: number): number[] =>
      [i, i + 1, i + 3, i + 1, i + 4, i + 3],
    )),
  };
  const whole: ILooseMesh = createMesh(sheet);
  const split: ILooseMesh = divideMesh(whole, sheet.rest, [], [{ cell: 0, place: [0.04, 0.06, 0] }]).mesh;
  assert.ok(split.count > whole.count);
  for (const mesh of [whole, split]) {
    const report: IFindingReport = createFindingReport("bending");
    const rest: Float64Array = new Float64Array(3 * mesh.count);
    for (let point: number = 0; point < mesh.count; ++point)
      for (let i: number = 3 * point; i < 3 * point + 3; ++i)
        for (let axis: number = 0; axis < 3; ++axis)
          rest[3 * point + axis] += mesh.weights[i] * sheet.rest[3 * mesh.points[i] + axis];
    const shape: ILooseSheet = prepareSheet(report, {
      index: 0, part: { body: 0, link: null, loose: 0 }, declared: sheet,
      materials: [{ id: sheet.material, material: null }], first: 0, count: mesh.count,
      radius: sheet.thickness / 2, mesh, rest,
    }, sheet);
    assert.deepEqual(report.findings, []);
    const cells: number[] = Array.from(mesh.parents.keys());
    const fabrics: ILooseFabric[] = Array.from(mesh.parents, (cell: number): ILooseFabric => readFabric(sheet, cell));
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
    assert.ok(visits > 0);
    function prepare(first: number): (order: readonly number[]) => Float64Array {
      const now: ILooseSheet = { ...shape, folds, first };
      reads = 0;
      const prepared: IPreparedSheetMatter = prepareSheetMatter({ fabrics }, now);
      assert.equal(reads, visits);
      return (order: readonly number[]): Float64Array => {
        const places: Float64Array = new Float64Array(3 * first + rest.length);
        places.set(rest, 3 * first);
        const sweep: ILooseSweep = {
          length: 1 / 960, places, before: places.slice(), forces: new Float64Array(places.length),
          lightness: new Float64Array(first + mesh.count).fill(1),
          states: new Float64Array(), inerts: new Float64Array(), thrusts: new Float64Array(), moved: new Float64Array(),
        };
        places[3 * (first + 4) + 2] = 0.01;
        reads = 0;
        bendSheet(sweep, { fabrics }, now, order, prepared.bends!);
        // Only the angle needs the fold's corners again.
        assert.equal(reads, visits);
        assert.ok(sweep.forces.subarray(0, 3 * first).every((force: number): boolean => force === 0));
        assert.ok(sweep.forces[3 * (first + 4) + 2] < 0);
        return sweep.forces.slice(3 * first);
      };
    }
    const apply: (order: readonly number[]) => Float64Array = prepare(0);
    for (const order of [cells.slice().reverse(), cells])
      assert.deepEqual(apply(order), prepare(3)(order));
    reads = 0;
    const flexible: IPreparedSheetMatter = prepareSheetMatter({
      fabrics: fabrics.map((fabric: ILooseFabric): ILooseFabric => ({ ...fabric, bend: 0 })),
    }, { ...shape, folds });
    assert.equal(reads, 0);
    assert.ok(flexible.bends!.every((bend: IPreparedSheetBend | null): boolean => bend === null));
  }
});
