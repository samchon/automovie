import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
} from "../contracts";

import { reconstructRecoveryModel } from "../artifact-reconstruction/reconstructRecoveryModel";
import { recoveryLevelSolids } from "../test/recovery/recoveryLevelSolids";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { extractRecoveryMeshSections } from "./extractRecoveryMeshSections";

type Point = [number, number, number];

describe("sweeping closed solids", (): void => {
  function sweep(solid: recoveryLevelSolids.ISolid, patch: Partial<IAutoMovieRecoveryInput> = {}): IAutoMovieRecoveryMeshSections {
    return requireRecoveryValue(extractRecoveryMeshSections({
      verticesMm: solid.vertices,
      triangles: solid.triangles,
      axis: [0, 0, 1],
      reference: [1, 0, 0],
      stepMm: 5,
      toleranceMm: 0.2,
      chordToleranceMm: 0.2,
      maxSections: 256,
      maxSpans: 1024,
      exactCoordinateAliases: false,
      sourceOrientationSign: 1,
      cornerDegrees: 30,
      ...patch,
    }));
  }
  function volume(vertices: readonly Point[], triangles: readonly Point[]): number {
    return triangles.reduce((sum: number, t: Point): number => {
      const [a, b, c] = t.map((i: number): Point => vertices[i]!) as [Point, Point, Point];
      return sum + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }, 0);
  }
  /** Rebuild a solid from its sections alone, and return its points in millimetres. */
  function rebuild(sections: IAutoMovieRecoveryMeshSections): { vertices: Point[]; triangles: Point[] } {
    assert.deepEqual(sections.topologyGaps, []);
    assert.deepEqual(sections.unconsumedEvents, []);
    const result = reconstructRecoveryModel(sections);
    assert.equal(result.type, "complete");
    const parts = result.value!.model.source.model.parts;
    assert.equal(parts.length, 1);
    const geometry = parts[0]!.geometry;
    if (geometry.type !== "mesh") throw new Error("A mesh was expected");
    const { positions, indices } = geometry.mesh;
    const rows = (list: ArrayLike<number>, scale: number): Point[] =>
      Array.from({ length: list.length / 3 }, (_: unknown, i: number): Point =>
        [list[3 * i]! * scale, list[3 * i + 1]! * scale, list[3 * i + 2]! * scale]);
    const triangles: Point[] = rows(indices!, 1);
    const runs: Map<string, number> = new Map();
    for (const t of triangles)
      for (let k: number = 0; k < 3; k++) {
        const a: number = t[k]!,
          b: number = t[(k + 1) % 3]!;
        const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
        runs.set(key, (runs.get(key) ?? 0) + (a < b ? 1 : -1));
      }
    assert.ok([...runs.values()].every((run: number): boolean => run === 0), "every edge has a face on both sides");
    return { vertices: rows(positions, 1000), triangles };
  }

  const stairs: recoveryLevelSolids.ISolid = recoveryLevelSolids.grid([0, 30, 60, 90, 120], [0, 80], [0, 17, 34, 51, 68], (i, _j, k) => k <= i);
  const flatSided: readonly [string, recoveryLevelSolids.ISolid][] = [
    ["a cube", recoveryLevelSolids.grid([0, 40], [0, 40], [0, 40], () => true)],
    ["a table", recoveryLevelSolids.grid([0, 6, 94, 100], [0, 6, 54, 60], [0, 70, 75], (i, j, k) => k === 1 || (i !== 1 && j !== 1))],
    ["a staircase", stairs],
    ["a square tube", recoveryLevelSolids.grid([0, 10, 30, 40], [0, 10, 30, 40], [0, 40], (i, j) => i !== 1 || j !== 1)],
    ["an arch", recoveryLevelSolids.grid([0, 20, 60, 80], [0, 20], [0, 60, 80], (i, _j, k) => k === 1 || i !== 1)],
    ["a plate with nine holes", recoveryLevelSolids.grid([0, 5, 10, 15, 20, 25, 30, 35], [0, 5, 10, 15, 20, 25, 30, 35], [0, 12], (i, j) => i % 2 === 0 || j % 2 === 0)],
  ];
  for (const [name, solid] of flatSided)
    test(`rebuilds ${name} without a gap and without a change of size`, (): void => {
      const built = rebuild(sweep(solid));
      assert.equal(recoveryLevelSolids.eulerNumber(built.triangles), recoveryLevelSolids.eulerNumber(solid.triangles));
      const size: number = volume(solid.vertices, solid.triangles);
      assert.ok(Math.abs(volume(built.vertices, built.triangles) / size - 1) <= 1e-12);
      const flats: Set<number> = new Set(solid.vertices.map(([, , z]: Point): number => z));
      const [low, high]: number[] = [Math.min(...flats), Math.max(...flats)];
      for (const [, , z] of built.vertices) assert.ok(z >= low! - 1e-12 * high! && z <= high! * (1 + 1e-12));
    });

  test("rebuilds a torus that lies and one that stands", (): void => {
    const lying: recoveryLevelSolids.ISolid = recoveryLevelSolids.torus(40, 24, 40, 12);
    const standing: recoveryLevelSolids.ISolid = { ...lying, vertices: lying.vertices.map(([x, y, z]: Point): Point => [z, x, y]) };
    for (const solid of [lying, standing]) {
      const sections = sweep(solid);
      if (solid === standing) {
        // One start, one end and two forks, each fork with two cuts.
        assert.deepEqual(sections.loft.events.map(({ kind }) => kind), ["minimum", "maximum"]);
        assert.equal(sections.levels?.length, 2);
      }
      const built = rebuild(sections);
      assert.equal(recoveryLevelSolids.eulerNumber(built.triangles), 0);
      const share: number = volume(built.vertices, built.triangles) / volume(solid.vertices, solid.triangles);
      // Straight walls between cuts 5 mm apart lie inside the tube of radius 12 mm.
      assert.ok(share > 0.94 && share < 1);
    }
  });

  test("divides one curve into five branches at one vertex", (): void => {
    const solid: recoveryLevelSolids.ISolid = recoveryLevelSolids.fork(5, 12);
    const sections: IAutoMovieRecoveryMeshSections = sweep(solid);
    const fork = sections.loft.intervals.find(({ beforeMm }) => beforeMm === 0)!;
    assert.deepEqual(fork.groups.map(({ before, after }) => [before.length, after.length]), [[1, 5]]);
    assert.equal(recoveryLevelSolids.eulerNumber(rebuild(sections).triangles), 2);
  });

  test("closes a roof flat within the tolerance before its ridge", (): void => {
    const house: recoveryLevelSolids.ISolid = {
      vertices: [[0, 0, 0], [60, 0, 0], [60, 40, 0], [0, 40, 0], [0, 0, 30], [60, 0, 30], [60, 40, 30], [0, 40, 30], [0, 20, 50], [60, 20, 50]],
      triangles: [[0, 2, 1], [0, 3, 2], [0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6], [4, 5, 9], [4, 9, 8], [6, 7, 8], [6, 8, 9], [1, 2, 6], [1, 6, 5], [5, 6, 9], [3, 0, 4], [3, 4, 7], [4, 8, 7]],
    };
    for (const sign of [1, -1]) {
      const turned: recoveryLevelSolids.ISolid = { ...house, vertices: house.vertices.map(([x, y, z]: Point): Point => [x, sign * y, sign * z]) };
      const built = rebuild(sweep(turned));
      assert.equal(recoveryLevelSolids.eulerNumber(built.triangles), 2);
      assert.ok(Math.abs(Math.max(...built.vertices.map(([, , z]: Point): number => sign * z)) - (50 - 0.2)) <= 1e-9);
    }
  });

  test("keeps a cavity, and turns a mesh wound inwards as its registered side says", (): void => {
    const outer: recoveryLevelSolids.ISolid = flatSided[0]![1],
      inner: recoveryLevelSolids.ISolid = recoveryLevelSolids.grid([10, 25], [10, 25], [10, 25], () => true);
    const offset: number = outer.vertices.length;
    const hollow = rebuild(sweep({
      vertices: [...outer.vertices, ...inner.vertices],
      triangles: [...outer.triangles, ...inner.triangles.map(([a, b, c]: Point): Point => [a + offset, c + offset, b + offset])],
    }));
    assert.ok(Math.abs(volume(hollow.vertices, hollow.triangles) - (40 ** 3 - 15 ** 3)) <= 1e-7);
    const inwards = rebuild(sweep(
      { ...outer, triangles: outer.triangles.map(([a, b, c]: Point): Point => [a, c, b]) },
      { sourceOrientationSign: -1 },
    ));
    assert.ok(Math.abs(volume(inwards.vertices, inwards.triangles) - 40 ** 3) <= 1e-7);
  });

  test("sees level faces also after a turn that rounds their heights", (): void => {
    const [w, x, y, z]: number[] = [0.7, 0.1, -0.5, 0.5];
    const turn = (p: Point): Point => [
      (1 - 2 * (y! * y! + z! * z!)) * p[0] + 2 * (x! * y! - w! * z!) * p[1] + 2 * (x! * z! + w! * y!) * p[2],
      2 * (x! * y! + w! * z!) * p[0] + (1 - 2 * (x! * x! + z! * z!)) * p[1] + 2 * (y! * z! - w! * x!) * p[2],
      2 * (x! * z! - w! * y!) * p[0] + 2 * (y! * z! + w! * x!) * p[1] + (1 - 2 * (x! * x! + y! * y!)) * p[2],
    ];
    const sections: IAutoMovieRecoveryMeshSections = sweep(
      { ...stairs, vertices: stairs.vertices.map(turn) },
      { axis: turn([0, 0, 1]), reference: turn([1, 0, 0]) },
    );
    assert.equal(sections.levels?.length, 5);
    assert.equal(recoveryLevelSolids.eulerNumber(rebuild(sections).triangles), 2);
  });

  test("draws steps as slopes when their sections exceed the capacity, and says so", (): void => {
    const all: number = sweep(stairs).loft.sections.length;
    const few: IAutoMovieRecoveryMeshSections = sweep(stairs, { maxSections: all - 1 });
    assert.ok(few.diagnostics.some((line: string): boolean => line.startsWith("3 flat steps are drawn as slopes")));
    assert.equal(recoveryLevelSolids.eulerNumber(rebuild(few).triangles), 2);
  });
});
