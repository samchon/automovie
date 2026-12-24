import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryHull,
  IAutoMovieRecoveryHullInput,
  IAutoMovieRecoveryHullView,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { carveRecoveryHull } from "./carveRecoveryHull";

describe("carveRecoveryHull", (): void => {
  const size: number = 40;
  /** A parallel view of 1 mm pixels whose picture axes are two axes of the frame. */
  function view(
    id: string,
    across: number,
    down: number,
    covers: (u: number, v: number) => boolean,
  ): IAutoMovieRecoveryHullView {
    function row(axis: number): number[] {
      return [0, 1, 2, 3].map((i: number): number => (i === axis ? 1 : i === 3 ? size / 2 : 0));
    }
    return {
      id,
      width: size,
      height: size,
      coverage: Array.from({ length: size * size }, (_: unknown, i: number): number =>
        covers((i % size) + 0.5 - size / 2, Math.floor(i / size) + 0.5 - size / 2) ? 1 : 0,
      ),
      projection: [...row(across), ...row(down), 0, 0, 0, 1],
    };
  }
  function input(views: IAutoMovieRecoveryHullView[]): IAutoMovieRecoveryHullInput {
    return {
      views,
      minimumMm: [-15, -15, -15],
      maximumMm: [15, 15, 15],
      spacingMm: 1.5,
      toleranceMm: 0.01,
      maxSamples: 1e6,
    };
  }
  function hull(result: IAutoMovieRecoveryResult<IAutoMovieRecoveryHull>): IAutoMovieRecoveryHull {
    assert.ok(result.value !== null);
    return result.value;
  }
  /** The enclosed volume, positive when the faces look outward. */
  function volume({ verticesMm: v, triangles }: IAutoMovieRecoveryHull): number {
    return triangles.reduce((sum: number, [i, j, k]): number => {
      const [a, b, c] = [v[i]!, v[j]!, v[k]!];
      return sum + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }, 0);
  }
  /** Vertices less edges plus faces; every edge must join two faces that run it both ways. */
  function characteristic({ verticesMm, triangles }: IAutoMovieRecoveryHull): number {
    const edges: Set<string> = new Set(
      triangles.flatMap(([a, b, c]): string[] => [`${a}:${b}`, `${b}:${c}`, `${c}:${a}`]),
    );
    assert.equal(edges.size, 3 * triangles.length);
    for (const edge of edges) assert.ok(edges.has(edge.split(":").reverse().join(":")));
    return verticesMm.length - edges.size / 2 + triangles.length;
  }

  test("carves a box from three parallel views", (): void => {
    const box = (u: number, v: number): boolean => Math.abs(u) < 10 && Math.abs(v) < 10;
    const result = carveRecoveryHull(input([view("front", 0, 1, box), view("side", 2, 1, box), view("top", 0, 2, box)]));
    assert.ok(result.success);
    assert.equal(characteristic(result.value), 2);
    for (const axis of [0, 1, 2]) {
      const values: number[] = result.value.verticesMm.map((p): number => p[axis]!);
      assert.ok(Math.abs(Math.max(...values) - 10) < 0.02);
      assert.ok(Math.abs(Math.min(...values) + 10) < 0.02);
    }
    // Only the edges are cut off, by less than one spacing.
    assert.ok(volume(result.value) > 7000 && volume(result.value) < 8010);
  });

  test("keeps the hole of a ring seen from its axis", (): void => {
    const ring = view("front", 0, 1, (u: number, v: number): boolean => Math.abs(Math.hypot(u, v) - 8) < 4);
    const slab = view("top", 0, 2, (_u: number, v: number): boolean => Math.abs(v) < 4);
    const result = carveRecoveryHull(input([ring, slab]));
    assert.ok(result.success);
    assert.equal(characteristic(result.value), 0);
  });

  test("names what it leaves out and still gives the body", (): void => {
    const disk = view("front", 0, 1, (u: number, v: number): boolean => Math.hypot(u, v) < 8);
    const broken: IAutoMovieRecoveryHullView = { ...disk, id: "broken", projection: [] };
    const result = carveRecoveryHull({ ...input([disk, broken]), maxSamples: 4000 });
    assert.ok(!result.success);
    assert.equal(result.type, "partial");
    assert.deepEqual(
      result.errors.map(({ path }): string => path),
      ["$input.views[1]", "$input.maxSamples", "$input.maximumMm"],
    );
    assert.ok(hull(result).spacingMm[0] > 1.5);
    assert.equal(characteristic(hull(result)), 2);
  });

  test("tells silhouettes that share no space", (): void => {
    const left = view("left", 0, 1, (u: number): boolean => u < -5);
    const right = view("right", 0, 1, (u: number): boolean => u > 5);
    const result = carveRecoveryHull(input([left, right]));
    assert.equal(result.type, "partial");
    assert.deepEqual(hull(result).triangles, []);
  });

  test("carves with assumed settings where the stated ones have no meaning", (): void => {
    const disk = view("front", 0, 1, (u: number, v: number): boolean => Math.hypot(u, v) < 8);
    const result = carveRecoveryHull({ ...input([disk]), spacingMm: 0, toleranceMm: -1, maxSamples: 0 });
    assert.ok(!result.success && result.type === "partial");
    assert.deepEqual(
      result.errors.slice(0, 3).map(({ path }): string => path),
      ["$input.spacingMm", "$input.maxSamples", "$input.toleranceMm"],
    );
    assert.deepEqual(hull(result).spacingMm, [30 / 64, 30 / 64, 30 / 64]);
    assert.equal(characteristic(hull(result)), 2);
  });
});
