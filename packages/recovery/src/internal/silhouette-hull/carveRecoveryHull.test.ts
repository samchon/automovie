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
import { readRecoveryCoverage } from "./readRecoveryCoverage";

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

  test("a scaled homogeneous projection retains its veto and exact half-coverage vote", () => {
    const camera = (m: number, value: number): IAutoMovieRecoveryHullView => ({
      id: String(m), width: 1, height: 1, coverage: [value],
      projection: [m, 0, 0, 0, 0, m, 0, 0, 0, 0, m, 0],
    });
    const carve = (...views: IAutoMovieRecoveryHullView[]) => AutoMovieRecoveryFitting.carveHull({
      ...input(views), minimumMm: [1, 1, 1], maximumMm: [3, 3, 3],
      spacingMm: 2, toleranceMm: 4, maxSamples: 27,
    });
    // Only (2,2,2) can vote. Its pixel is (1,1) at either matrix scale.
    for (const value of [0, 0.5 - Number.EPSILON / 4, 0.5, 0.5 + Number.EPSILON / 2, 1]) {
      const ordinary = carve(camera(1, value));
      const scaled = carve(camera(1e308, value));
      assert.deepEqual(scaled, ordinary);
      assert.equal(hull(scaled).triangles.length > 0, value >= 0.5);
      assert.equal(hull(carve(camera(1, 1), camera(1e308, value))).triangles.length > 0, value >= 0.5);
    }
    for (const depth of [0, -1]) {
      assert.equal(hull(carve(camera(depth, 1))).triangles.length, 0);
      assert.ok(hull(carve(camera(depth, 0), camera(1, 1))).triangles.length > 0);
    }
  });

  test("keeps a veto after overflowing products cancel at subnormal depth", () => {
    const yes: IAutoMovieRecoveryHullView = {
      id: "positive", width: 1, height: 1, coverage: [1],
      projection: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    };
    const carve = (m: number, depth: number) => AutoMovieRecoveryFitting.carveHull({
      ...input([yes, { ...yes, id: "veto", coverage: [0],
        projection: [m, -m, 0, 0, 0, 0, 0, 0, 0, 0, 0, depth] }]),
      minimumMm: [1, 1, 1], maximumMm: [3, 3, 3],
      spacingMm: 2, toleranceMm: 4, maxSamples: 27,
    });
    // The only sample is (2,2,2). Its first numerator is exactly zero.
    const veto = carve(1, 1);
    assert.ok(!veto.success && veto.value);
    assert.deepEqual(veto.errors.map(({ path }) => path), ["$input.views"]);
    assert.deepEqual(veto.value.triangles, []);
    assert.deepEqual(carve(1e308, Number.MIN_VALUE), veto);
    for (const depth of [0, -Number.MIN_VALUE])
      assert.ok(hull(carve(1e308, depth)).triangles.length > 0);
    assert.deepEqual(carve(1e308, Number.MIN_VALUE), veto);
  });

  test("preserves a seeing veto when depth rounds to zero in a point or block", () => {
    const yes: IAutoMovieRecoveryHullView = {
      id: "positive", width: 1, height: 1, coverage: [1],
      projection: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    };
    for (const n of [1, 8, 16]) {
      // All interior points lie at z=1/2. Multiplying the veto camera
      // by any positive factor keeps (0,0) in front of the image plane.
      const carve = (m: number) => AutoMovieRecoveryFitting.carveHull({
        ...input([yes, { ...yes, id: "veto", coverage: [0],
          projection: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, m, 0] }]),
        minimumMm: [0, 0, 0], maximumMm: [n, n, 1], spacingMm: 1, toleranceMm: 2,
      });
      const veto = carve(1);
      assert.ok(!veto.success && veto.value);
      assert.deepEqual(veto.errors.map(({ path }) => path), ["$input.views"]);
      assert.deepEqual(veto.value.triangles, []);
      const unseen = carve(0);
      assert.ok(hull(unseen).triangles.length > 0);
      assert.deepEqual(carve(-Number.MIN_VALUE), unseen);
      assert.deepEqual(carve(2 * Number.MIN_VALUE), veto);
      assert.deepEqual(carve(Number.MIN_VALUE), veto);
    }
  });

  test("preserves a seeing veto across underflow and a reversed rounded depth sign", () => {
    const yes: IAutoMovieRecoveryHullView = {
      id: "positive", width: 1, height: 1, coverage: [1],
      projection: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    };
    const camera = (depth: readonly number[]): IAutoMovieRecoveryHullView => ({
      ...yes, id: "veto", coverage: [0], projection: [0, 0, 0, 0, 0, 0, 0, 0, ...depth],
    });
    const carve = (view: IAutoMovieRecoveryHullView) => AutoMovieRecoveryFitting.carveHull({
      ...input([yes, view]), minimumMm: [0, 0, 0], maximumMm: [1, 1, 1],
      spacingMm: 1, toleranceMm: 2, maxSamples: 27,
    });
    const veto = carve(camera([0, 0, 0, 1]));
    const unseen = carve(camera([0, 0, 0, 0]));
    assert.ok(!veto.success && veto.value);
    assert.deepEqual(veto.errors.map(({ path }) => path), ["$input.views"]);
    assert.deepEqual(veto.value.triangles, []);
    assert.ok(hull(unseen).triangles.length > 0);
    // At the sole centre (1/2,1/2,1/2) the exact depths are MIN,
    // MIN/2 and 2^-55. The final ordinary sum instead gives -2^-55.
    const m = Number.MIN_VALUE;
    for (const row of [[m, m, 0, 0], [2, m, -2, 0], [2, 2 ** -53, -2, -(2 ** -55)]]) {
      for (const sign of [1, -1]) {
        const view = camera(row.map((value) => sign * value));
        const block = prepareRecoveryHullBlock(view, 1)([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]);
        // A conservative subdivision is valid. A decisive vote must agree with exact depth.
        assert.ok(block === "mixed" || block === (sign > 0 ? "outside" : "unseen"), JSON.stringify(view.projection));
        assert.deepEqual(carve(view), sign > 0 ? veto : unseen);
      }
    }
    assert.deepEqual(carve(camera([m, -m, 0, 0])), unseen);
  });

  test.each([1, 8, 16])("preserves a seeing veto and exact image bounds across %i centres", (n) => {
    const yes: IAutoMovieRecoveryHullView = {
      id: "positive", width: 1, height: 1, coverage: [1],
      projection: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    };
    const carve = (depth: number[], numerator = [0, 0, 0, 0], vertical = false) => {
      const zero = [0, 0, 0, 0];
      const projection = vertical ? [...zero, ...numerator, ...depth] : [...numerator, ...zero, ...depth];
      return AutoMovieRecoveryFitting.carveHull({
        ...input([yes, { ...yes, id: "veto", coverage: [0], projection }]),
        minimumMm: [0, 0, 0], maximumMm: [1, n, 1], spacingMm: 1, toleranceMm: 2,
        maxSamples: 9 * (n + 2),
      });
    };
    const unseen = carve([0, 0, 0, -1]);
    const veto = carve([0, 0, 0, 1]);
    assert.ok(hull(unseen).triangles.length > 0);
    assert.deepEqual(hull(veto).triangles, []);
    // At x=z=1/2 the depth is y/2^58 - 1/2^60, positive for every
    // centre. Adding y/2^58 to 1 first loses that term even at y=15.5.
    const depth = [2, 2 ** -58, -2, -(2 ** -60)];
    assert.deepEqual(carve(depth), veto);
    assert.deepEqual(carve(depth.map((value) => -value)), unseen);
    const m = Number.MIN_VALUE;
    const tiny = [0, 0, 3 * m, 0];
    for (const vertical of [false, true]) {
      // Exact ratios 1, 4/3 and -1/3. Rounded products alone give 1, 1 and -0.
      assert.deepEqual(carve(tiny, tiny, vertical), veto);
      assert.deepEqual(carve(tiny, [0, 0, 0, 2 * m], vertical), unseen);
      assert.deepEqual(carve(tiny, [0, 0, -m, 0], vertical), unseen);
    }
  });

  test.each([0, 4])("certifies the image edge after cancellation on projection row %i", (axis) => {
    const point: [number, number, number] = [1, 1, 1];
    for (const [bias, visible] of [
      [-Number.MIN_VALUE, false], [0, true], [Number.MIN_VALUE, true],
      [1 - Number.EPSILON / 2, true], [1, true], [1 + Number.EPSILON, false],
    ] as const) {
      const projection = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
      // The large terms cancel exactly. The small bias is the projected coordinate.
      projection.splice(axis, 4, 1, bias, -1, 0);
      const view = { id: "edge", projection, width: 1, height: 1, coverage: [0] };
      assert.equal(readRecoveryCoverage(view, point), visible ? 0 : null, String(bias));
      const block = prepareRecoveryHullBlock(view, 1)(point, point);
      assert.ok(block === "mixed" || block === (visible ? "outside" : "unseen"));
    }
  });

  test("rounds the cancelled pixel quotient to even across the half-coverage boundary", () => {
    const unit = Number.MIN_VALUE;
    const depth = 9007199254740992 * unit;
    // At (2,2,2), u = 1 + offset / 2^53. One unit above 1 is
    // halfway to the next double. One unit below 1 is representable.
    for (const offset of [-1, 0, 1, 2]) for (const rising of [true, false]) {
      const result = AutoMovieRecoveryFitting.carveHull({
        ...input([{
          id: "tie", width: 2, height: 1, coverage: rising ? [0, 1] : [1, 0],
          projection: [1e308, -1e308, depth / 2, offset * unit, 0, 0, 0, 0, 0, 0, 0, depth],
        }]),
        minimumMm: [1, 1, 1], maximumMm: [3, 3, 3],
        spacingMm: 2, toleranceMm: 4, maxSamples: 27,
      });
      assert.equal(hull(result).triangles.length > 0, rising ? offset >= 0 : offset <= 1);
    }
  });

  test("matches direct fractional pixel votes in overflowing blocks at both grid sizes", () => {
    for (const n of [8, 16]) for (const quarter of [3, 4, 5]) {
      // Only x=y lands in frame. Across the two centres the coverage
      // rises from 0 to 1, so the diagonal reads 1/4, 1/2 or 3/4.
      function carve(blocks: boolean) {
        const width = blocks ? 2 : n * n + 1;
        let reads = 0;
        const coverage = new Proxy(Array.from({ length: width }, (_, i) => i === 1 ? 1 : 0), {
          get(target, key, receiver): unknown {
            if (key === "0" || key === "1") ++reads;
            return Reflect.get(target, key, receiver);
          },
        });
        const unit = blocks ? Number.MIN_VALUE : 1;
        const m = blocks ? 1e308 : 4 * (width + 2);
        const result = AutoMovieRecoveryFitting.carveHull({
          ...input([{ id: "diagonal", width, height: 1, coverage,
            projection: [m, -m, 0, quarter * unit, 0, 0, 0, 0, 0, 0, 0, 4 * unit] }]),
          minimumMm: [2, 2, 0], maximumMm: [2 + n, 2 + n, 1],
          spacingMm: 1, toleranceMm: 2,
        });
        // One layer, no edge refinement. The direct mask is too large
        // to integrate. The overflowing block must subdivide to points.
        assert.ok(reads >= n && reads <= 4 * n, `${reads} reads for ${n} visible points`);
        return result;
      }
      const direct = carve(false);
      assert.equal(hull(direct).triangles.length > 0, quarter >= 4);
      assert.deepEqual(carve(true), direct);
    }
  });

  test("bisects large finite grid edges and refuses unrepresentable padding before sampling", () => {
    const mask: IAutoMovieRecoveryHullView = {
      id: "constant", width: 1, height: 1, coverage: [1],
      projection: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    };
    const calls: number[] = [];
    const carve = (low: number, high: number) => AutoMovieRecoveryFitting.carveHull({
      ...input([mask]), minimumMm: [low, 0, 0], maximumMm: [high, 1, 1],
      spacingMm: 3e307, toleranceMm: 3e307, maxSamples: 27,
    }, { onProgress: (_, completed) => { calls.push(completed); } });
    const good = carve(1e308, 1.2e308);
    assert.ok(!good.success && good.value && good.value.triangles.length > 0);
    assert.deepEqual(good.errors.map(({ path }) => path), ["$input.maximumMm"]);
    // Midpoints along x are the two box faces or the interior centre.
    const normalized = good.value.verticesMm.map(([x]) => x / 1e308);
    assert.ok(normalized.every(x => [1, 1.1, 1.2].some(want => Math.abs(x - want) <= 4 * Number.EPSILON)));
    assert.ok(Math.abs(Math.min(...normalized) - 1) <= 4 * Number.EPSILON);
    assert.ok(Math.abs(Math.max(...normalized) - 1.2) <= 4 * Number.EPSILON);
    assert.ok(calls.length > 0);
    calls.length = 0;
    for (const sign of [1, -1]) {
      const refused = sign > 0 ? carve(1.55e308, 1.75e308) : carve(-1.75e308, -1.55e308);
      assert.ok(!refused.success && refused.value === null);
      assert.equal(refused.type, "refused");
      assert.deepEqual(refused.errors.map(({ path }) => path), ["$input.maximumMm"]);
      assert.match(refused.errors[0]!.reason, /padding/u);
      assert.deepEqual(calls, []);
    }
    assert.deepEqual(carve(1e308, 1.2e308), good);
  });

  test("subdivides overflowing mixed blocks and stops at the cancelled layer", () => {
    for (const n of [4, 8]) {
      const mask = (m: number): IAutoMovieRecoveryHullView => ({
        id: "perspective", width: 1, height: 1, coverage: [1],
        projection: [m, 0, 0, 0, 0, m, 0, 0, 0, 0, m, 0],
      });
      const request = (m: number): IAutoMovieRecoveryHullInput => ({
        ...input([mask(m)]), minimumMm: [2, 2, 2], maximumMm: [2 + n, 2 + n, 2 + n],
        spacingMm: 1, toleranceMm: 2,
      });
      // The same binary occupancy x<=z and y<=z can be encoded in an
      // oversized mask, forcing point-by-point classification.
      const width = n * n * n + 1;
      const exhaustive = AutoMovieRecoveryFitting.carveHull({
        ...request(1), views: [{ ...mask(1), width, coverage: Array.from({ length: width }, (_, i) => i === 0 ? 1 : 0) }],
      });
      assert.ok(hull(exhaustive).triangles.length > 0);
      assert.deepEqual(AutoMovieRecoveryFitting.carveHull(request(1e308)), exhaustive);
      const layers: number[] = [];
      const cancelled = AutoMovieRecoveryFitting.carveHull(request(1e308), {
        onProgress: (_, completed) => { layers.push(completed); },
        cancelled: () => layers.length === 1,
      });
      assert.equal(cancelled.type, "cancelled");
      assert.deepEqual(layers, [1]);
    }
  });

  test("a default tolerance stays positive at the smallest grid spacing", () => {
    const unit = Number.MIN_VALUE;
    const result = AutoMovieRecoveryFitting.carveHull({
      ...input([view("empty", 0, 1, () => false)]),
      minimumMm: [0, 0, 0], maximumMm: [2 * unit, 2 * unit, 2 * unit],
      spacingMm: unit, toleranceMm: 0, maxSamples: 64,
    });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.toleranceMm", "$input.views"]);
    assert.deepEqual(result.value.spacingMm, [unit, unit, unit]);
    assert.deepEqual(result.value.triangles, []);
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
