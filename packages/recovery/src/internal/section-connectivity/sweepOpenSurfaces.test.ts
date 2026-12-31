import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
} from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reconstructRecoveryOpenRun } from "../artifact-reconstruction/reconstructRecoveryOpenRun";
import { walkRecoveryComponents } from "../mesh-topology/walkRecoveryComponents";
import { recoveryLevelSolids } from "../test/recovery/recoveryLevelSolids";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { extractRecoveryMeshSections } from "./extractRecoveryMeshSections";
import { observeRecoveryOpenContinuation } from "./observeRecoveryOpenContinuation";

type Point = [number, number, number];

describe("sweeping open surfaces", (): void => {
  /**
   * Euler number, border lines and size, with points at one place taken as one.
   *
   * `crossings` counts the points where not two border edges meet, and `crowded`
   * is the length of the edges with more than two faces.
   */
  function measure({ vertices, triangles }: recoveryLevelSolids.ISolid): {
    euler: number;
    borders: number;
    crossings: number;
    area: number;
    rim: number;
    crowded: number;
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
    const next: Map<number, number[]> = new Map();
    let rim: number = 0,
      crowded: number = 0;
    for (const { from, to, count } of uses.values()) {
      if (count === 2) continue;
      const [p, q]: Point[] = [places[from]!, places[to]!];
      const length: number = Math.hypot(p![0] - q![0], p![1] - q![1], p![2] - q![2]);
      if (count > 2) {
        crowded += length;
        continue;
      }
      next.set(from, [...(next.get(from) ?? []), to]);
      next.set(to, [...(next.get(to) ?? []), from]);
      rim += length;
    }
    return {
      euler: used.size - uses.size + faces,
      borders: walkRecoveryComponents(next.keys(), (at: number): number[] => next.get(at)!).length,
      crossings: [...next.values()].filter(({ length }: number[]): boolean => length !== 2).length,
      area,
      rim,
      crowded,
    };
  }

  /** Cut a mesh, and build it again from its sections. */
  function rebuild(source: recoveryLevelSolids.ISolid): recoveryLevelSolids.ISolid {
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
      sourceIdentity: "open-surface",
      sourceSelectionIdentity: "open-surface-selection",
    };
    const sections: IAutoMovieRecoveryMeshSections = requireRecoveryValue(extractRecoveryMeshSections(input));
    assert.deepEqual(sections.topologyGaps, []);
    const built = reconstructRecoveryOpenRun(
      sections,
      requireRecoveryValue(observeRecoveryOpenContinuation(input, sections)),
    );
    const solid: recoveryLevelSolids.ISolid = { vertices: [], triangles: [] };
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
  function without({ vertices, triangles }: recoveryLevelSolids.ISolid, inSide: (p: Point) => boolean): recoveryLevelSolids.ISolid {
    return {
      vertices,
      triangles: triangles.filter((t: Point): boolean => !t.every((i: number): boolean => inSide(vertices[i]!))),
    };
  }

  const stairs: recoveryLevelSolids.ISolid = recoveryLevelSolids.grid(
    [0, 30, 60, 90, 120], [0, 80], [0, 17, 34, 51, 68], (i, _j, k) => k <= i,
  );
  const cube: recoveryLevelSolids.ISolid = recoveryLevelSolids.grid([0, 40], [0, 40], [0, 40], () => true);
  const flat: readonly [string, recoveryLevelSolids.ISolid][] = [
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
    ["a tube", without(without(cube, ([, , z]: Point): boolean => z === 0), ([, , z]: Point): boolean => z === 40)],
    ["stairs without a side", without(stairs, ([, y]: Point): boolean => y === 0)],
    ["a cube with a flap on a level line", recoveryLevelSolids.flapped([40, 10, 10], [40, 30, 10], [60, 20, 25])],
    ["a cube with a flap that hangs from a level line", recoveryLevelSolids.flapped([40, 10, 30], [40, 30, 30], [60, 20, 15])],
  ];
  /** Rebuild a surface and compare its form and its lines. The areas are left to the caller. */
  function compare(source: recoveryLevelSolids.ISolid): { before: number; after: number } {
    const before = measure(source),
      after = measure(rebuild(source));
    assert.deepEqual(
      [after.euler, after.borders, after.crossings],
      [before.euler, before.borders, before.crossings],
    );
    assert.ok(Math.abs(after.rim / before.rim - 1) <= 1e-9);
    assert.ok(Math.abs(after.crowded - before.crowded) <= 1e-9 * before.rim);
    return { before: before.area, after: after.area };
  }
  for (const [name, source] of flat)
    test(`rebuilds ${name} with its border and its size`, (): void => {
      const { before, after } = compare(source);
      assert.ok(Math.abs(after / before - 1) <= 1e-9);
    });

  // The cut curve grows longer where the hole narrows, so its points do not climb
  // the edges of the cube upright. A chord of 1 mm then cuts at most a fortieth
  // off a side of 40 mm.
  for (const end of ["above", "below"] as const)
    test(`rebuilds a hole that ends in a point ${end}`, (): void => {
      const { before, after } = compare(recoveryLevelSolids.pierced(end));
      assert.ok(Math.abs(after / before - 1) <= 1 / 40);
    });
});
