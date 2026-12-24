import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reconstructRecoveryOpenRun } from "../artifact-reconstruction/reconstructRecoveryOpenRun";
import { recoveryLevelSolids as solids } from "../test/recovery/recoveryLevelSolids";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { extractRecoveryMeshSections } from "./extractRecoveryMeshSections";
import { observeRecoveryOpenContinuation } from "./observeRecoveryOpenContinuation";

type Point = [number, number, number];

describe("sweeping open surfaces", (): void => {
  /** Euler number, closed border lines and size, with points at one place taken as one. */
  function measure({ vertices, triangles }: solids.ISolid): {
    euler: number;
    borders: number;
    area: number;
    rim: number;
  } {
    const known: Map<string, number> = new Map();
    const places: Point[] = [];
    const ids: number[] = vertices.map((p: Point): number => {
      const key: string = p.map((x: number): number => Math.round(x * 1e6)).join();
      const old: number | undefined = known.get(key);
      if (old !== undefined) return old;
      known.set(key, places.length);
      return places.push(p) - 1;
    });
    const uses: Map<string, { from: number; to: number; count: number }> = new Map();
    let area: number = 0,
      faces: number = 0;
    const used: Set<number> = new Set();
    for (const triangle of triangles) {
      const corners: number[] = triangle.map((i: number): number => ids[i]!);
      if (new Set(corners).size < 3) continue;
      faces++;
      const [a, b, c]: Point[] = corners.map((i: number): Point => places[i]!);
      const u: number[] = b!.map((x: number, k: number): number => x - a![k]!),
        v: number[] = c!.map((x: number, k: number): number => x - a![k]!);
      area += Math.hypot(
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      ) / 2;
      for (const [k, from] of corners.entries()) {
        const to: number = corners[(k + 1) % 3]!;
        used.add(from);
        const key: string = `${Math.min(from, to)}:${Math.max(from, to)}`;
        const use = uses.get(key) ?? { from, to, count: 0 };
        use.count++;
        uses.set(key, use);
      }
    }
    const next: Map<number, number> = new Map();
    let rim: number = 0;
    for (const { from, to, count } of uses.values()) {
      assert.ok(count <= 2, "no edge has a third face");
      if (count === 2) continue;
      assert.ok(!next.has(from), "a border line does not cross itself");
      next.set(from, to);
      const [p, q]: Point[] = [places[from]!, places[to]!];
      rim += Math.hypot(p![0] - q![0], p![1] - q![1], p![2] - q![2]);
    }
    let borders: number = 0;
    while (next.size > 0) {
      let at: number | undefined = next.keys().next().value;
      borders++;
      while (at !== undefined) {
        const to: number | undefined = next.get(at);
        next.delete(at);
        at = to;
      }
    }
    return { euler: used.size - uses.size + faces, borders, area, rim };
  }

  /** Cut a mesh, and build it again from its sections. */
  function rebuild(source: solids.ISolid): solids.ISolid {
    const input: IAutoMovieRecoveryInput = {
      verticesMm: source.vertices,
      triangles: source.triangles,
      axis: [0, 0, 1],
      reference: [1, 0, 0],
      stepMm: 5,
      toleranceMm: 0.05,
      chordToleranceMm: 1,
      maxSections: 400,
      maxSpans: 1024,
      exactCoordinateAliases: false,
      sourceOrientationSign: 1,
      cornerDegrees: 30,
    };
    const sections: IAutoMovieRecoveryMeshSections = requireRecoveryValue(extractRecoveryMeshSections(input));
    assert.deepEqual(sections.topologyGaps, []);
    const built = reconstructRecoveryOpenRun(
      sections,
      requireRecoveryValue(observeRecoveryOpenContinuation(input, sections)),
    );
    const solid: solids.ISolid = { vertices: [], triangles: [] };
    for (const { geometry } of built.model.source.model.parts) {
      if (geometry.type !== "mesh") throw new Error("A mesh was expected");
      const { positions, indices } = geometry.mesh;
      const offset: number = solid.vertices.length;
      for (let i: number = 0; i < positions.length; i += 3)
        solid.vertices.push([positions[i]! * 1000, positions[i + 1]! * 1000, positions[i + 2]! * 1000]);
      for (let i: number = 0; i < indices!.length; i += 3)
        solid.triangles.push([indices![i]! + offset, indices![i + 1]! + offset, indices![i + 2]! + offset]);
    }
    return solid;
  }

  /** A solid without the triangles that lie wholly in one of its sides. */
  function without({ vertices, triangles }: solids.ISolid, inSide: (p: Point) => boolean): solids.ISolid {
    return {
      vertices,
      triangles: triangles.filter((t: Point): boolean => !t.every((i: number): boolean => inSide(vertices[i]!))),
    };
  }

  const stairs: solids.ISolid = solids.grid(
    [0, 30, 60, 90, 120], [0, 80], [0, 17, 34, 51, 68], (i, _j, k) => k <= i,
  );
  const cube: solids.ISolid = solids.grid([0, 40], [0, 40], [0, 40], () => true);
  const flat: readonly [string, solids.ISolid][] = [
    ["a triangle that hangs", { vertices: [[0, 0, 0], [30, 0, 30], [0, 0, 30]], triangles: [[0, 1, 2]] }],
    ["a triangle that stands", { vertices: [[0, 0, 0], [30, 0, 0], [15, 0, 30]], triangles: [[0, 1, 2]] }],
    ["the tails of a coat", {
      vertices: [
        [0, 0, 0], [24, 0, 0], [36, 0, 0], [60, 0, 0], [0, 0, 40],
        [30, 0, 40], [60, 0, 40], [0, 0, 80], [30, 0, 80], [60, 0, 80],
      ],
      triangles: [[0, 1, 5], [0, 5, 4], [2, 3, 6], [2, 6, 5], [4, 5, 8], [4, 8, 7], [5, 6, 9], [5, 9, 8]],
    }],
    ["a box without a lid", without(cube, ([, , z]: Point): boolean => z === 40)],
    ["a tube", without(cube, ([, , z]: Point): boolean => z === 0 || z === 40)],
    ["stairs without a side", without(stairs, ([, y]: Point): boolean => y === 0)],
  ];
  for (const [name, source] of flat)
    test(`rebuilds ${name} with its border and its size`, (): void => {
      const before = measure(source),
        after = measure(rebuild(source));
      assert.deepEqual([after.euler, after.borders], [before.euler, before.borders]);
      assert.ok(Math.abs(after.area / before.area - 1) <= 1e-9);
      assert.ok(Math.abs(after.rim / before.rim - 1) <= 1e-9);
    });
});
