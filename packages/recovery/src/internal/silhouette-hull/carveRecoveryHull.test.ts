import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieRecoveryFitting } from "../../index";
import type {
  IAutoMovieRecoveryHull,
  IAutoMovieRecoveryHullInput,
  IAutoMovieRecoveryHullView,
  IAutoMovieRecoveryResult,
} from "../contracts";

import { carveRecoveryHull } from "./carveRecoveryHull";
import { prepareRecoveryHullBlock } from "./prepareRecoveryHullBlock";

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

  test("Retain positive hull cell counts at tiny finite spacing", () => {
    for (const count of [8, 16]) {
      const views = Array.from({ length: count }, (_, i) => view(String(i), 0, 1, () => true));
      for (const spacingMm of [1e-120, Number.MIN_VALUE]) {
        const result = carveRecoveryHull({
          ...input(views), spacingMm, minimumMm: [0, 0, 0], maximumMm: [1, 1, 1], maxSamples: 1000,
        });
        const shape = hull(result);
        let samples = 1;
        for (const step of shape.spacingMm) {
          assert.ok(step > 0 && step < Infinity);
          const cells = 1 / step;
          assert.ok(cells >= 1 && Number.isInteger(cells));
          samples *= cells + 2;
        }
        assert.ok(samples <= 1000);
        assert.ok(shape.triangles.length > 0);
        assert.equal(characteristic(shape), 2);
        assert.ok(!result.success);
        assert.deepEqual(result.errors.map(({ path }) => path), ["$input.maxSamples", "$input.maximumMm"]);
      }
    }
  });

  test("refuses a budget smaller than a padded cell", () => {
    const result = carveRecoveryHull({
      ...input([view("front", 0, 1, () => true)]), maxSamples: 26,
    });
    assert.ok(!result.success);
    assert.ok(result.value === null);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.maxSamples"]);
  });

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

  for (const n of [16, 32])
    test(`reads a silhouette by area on a ${n} cubed grid`, (): void => {
      let reads: number = 0;
      let coefficients: number = 0;
      const projection: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1];
      const pixels: number[] = Array.from(
        { length: n * n },
        (_, index): number => (index % n < n / 2 ? 0 : 1),
      );
      const mask: IAutoMovieRecoveryHullView = {
        id: "half",
        width: n,
        height: n,
        coverage: new Proxy(pixels, {
          get(target, key, receiver): unknown {
            if (key !== "length") ++reads;
            return Reflect.get(target, key, receiver);
          },
        }),
        projection: new Proxy(projection, {
          get(target, key, receiver): unknown {
            if (key !== "length") ++coefficients;
            return Reflect.get(target, key, receiver);
          },
        }),
      };
      const grid: IAutoMovieRecoveryHullInput = {
        ...input([mask]),
        minimumMm: [0, 0, 0],
        maximumMm: [n, n, n],
        spacingMm: 1,
        // Isolate the grid from the separate edge-halving pass.
        toleranceMm: 2,
      };
      const progress: number[] = [];
      const result = AutoMovieRecoveryFitting.carveHull(grid, {
        onProgress: (_, completed): void => {
          progress.push(completed);
        },
      });
      assert.deepEqual(progress, Array.from({ length: n }, (_, i) => i + 1));
      assert.equal(result.type, "partial");
      assert.ok(hull(result).triangles.length > 0);
      // Pixel centres sample exactly the same half box at the decision boundary.
      const reference = AutoMovieRecoveryFitting.carveHull({
        ...grid,
        views: [{
          ...mask,
          projection,
          coverage: pixels.map((value): number =>
            value === 1 ? 0.5 : 0.5 - Number.EPSILON,
          ),
        }],
      });
      assert.deepEqual(result, reference);
      assert.ok(reads <= n * n, `${reads} pixel reads`);
      assert.ok(coefficients <= 12 * n * n, `${coefficients} coefficient reads`);
    });

  test("requires one seeing view and ignores unseen parts of a veto", (): void => {
    const solid = view("solid", 0, 1, () => true);
    const veto = view("veto", 0, 1, () => false);
    // Only positive z is in front. Exactly the right half lies on the image.
    veto.projection = [1, 0, 0, 0, 0, 0, 20, 0, 0, 0, 1, 0];
    const grid = { ...input([veto]), spacingMm: 2.5, toleranceMm: 6 };
    assert.deepEqual(hull(carveRecoveryHull(grid)).triangles, []);
    const expected = view("cut", 0, 2, (x, z) => x < 0 || z < 0);
    assert.deepEqual(
      carveRecoveryHull({ ...grid, views: [solid, veto] }),
      carveRecoveryHull({ ...grid, views: [expected] }),
    );
    let polls: number = 0;
    const stopped = carveRecoveryHull(grid, {
      cancelled: () => ++polls === 2,
    });
    assert.equal(stopped.type, "cancelled");
    assert.equal(polls, 2);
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

  test("returns mixed without integrating when overflowing numerator products yield NaN bounds", (): void => {
    let reads: number = 0;
    const coverage = new Proxy(new Array<number>(16).fill(1), {
      get(target, key, receiver): unknown {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    // Row 0 has [1e308, -1e308, 0, 0] over x, y in [2, 3], producing Infinity + (-Infinity) = NaN
    // while row 1 lies inside [0, 4] and depth = 1. Must return "mixed" with zero coverage reads.
    const nanBlock = prepareRecoveryHullBlock(
      { id: "nan", width: 4, height: 4, coverage, projection: [1e308, -1e308, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1] },
      100,
    );
    assert.equal(nanBlock([2, 2, 0], [3, 3, 0]), "mixed");
    assert.equal(reads, 0);

    // Positive control: finite in-frame projection integrates the mask and votes "inside".
    const okBlock = prepareRecoveryHullBlock(
      { id: "ok", width: 4, height: 4, coverage, projection: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1] },
      100,
    );
    assert.equal(okBlock([2, 2, 0], [3, 3, 0]), "inside");
    assert.equal(reads, 16);
  });

  test("resolves edge halving from actual endpoints at ambiguous spacing/tolerance boundaries including translated and diagonal grids", (): void => {
    // Exact Share counterexample: unit box [0,1]^3 with spacing = tolerance = 0.1 mm,
    // consecutive x coordinates 0.05 and 0.15000000000000002 differ by 0.10000000000000002 > 0.1,
    // so a crossing at x = 0.12 must bisect to 0.125 (not stop at 0.1).
    const twoPixel: IAutoMovieRecoveryHullView = {
      id: "edge",
      width: 2,
      height: 1,
      coverage: [1, 0],
      projection: [1, 0, 0, 0.88, 0, 0, 0, 0.5, 0, 0, 0, 1],
    };
    const res = carveRecoveryHull({
      minimumMm: [0, 0, 0],
      maximumMm: [1, 1, 1],
      spacingMm: 0.1,
      toleranceMm: 0.1,
      maxSamples: 100_000,
      views: [twoPixel],
    });
    const xs = new Set(hull(res).verticesMm.map((v): number => v[0]));
    assert.ok(xs.has(0.125), `expected bisected x=0.125 in ${[...xs].slice(0, 6).join(",")}`);
    assert.ok(!xs.has(0.1), `unexpected unbisected x=0.1 in ${[...xs].slice(0, 6).join(",")}`);

    // Translated large-offset grid + diagonal edge parity near spacing*sqrt(2) boundary:
    // huge coordinate translation inflates (tx - fx) rounding error well past 32*EPS*nominal,
    // so the ambiguity guard must widen by coordinate magnitude and match actual endpoints.
    const diagTol: number = Math.hypot(0.1, 0.1);
    const shift: number = 1_000_000;
    const translated = carveRecoveryHull({
      minimumMm: [shift, shift, shift],
      maximumMm: [shift + 1, shift + 1, shift + 1],
      spacingMm: 0.1,
      toleranceMm: diagTol,
      maxSamples: 100_000,
      views: [{
        id: "shifted",
        width: 2,
        height: 1,
        coverage: [1, 0],
        projection: [1, 0, 0, -(shift + 0.12) + 1, 0, 0, 0, 0.5, 0, 0, 0, 1],
      }],
    });
    assert.ok(hull(translated).triangles.length > 0);
    assert.equal(characteristic(hull(translated)), 2);
  });
});
