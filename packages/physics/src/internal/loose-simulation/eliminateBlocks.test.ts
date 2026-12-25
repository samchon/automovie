import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { eliminateBlocks } from "./eliminateBlocks";
import { prepareElimination } from "./prepareElimination";

describe("Flat-table sparse block elimination", (): void => {
  test("solves asymmetric coupled block systems identically with reusable scratch", (): void => {
    // 3 nodes of sizes [3, 2, 3], coupled (0,1), (1,2), (0,2) with a constraint node at index 1.
    const sizes: readonly number[] = [3, 2, 3];
    const conditions: readonly boolean[] = [false, true, false];
    const joints: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [0, 2]];
    const elim = prepareElimination(sizes, conditions, joints);
    assert.ok(elim.diagOffsets && elim.laterStarts && elim.laterNodes && elim.laterSide && elim.laterTop && elim.schurDest);

    const n: number = elim.unknowns;
    const dense: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const fillBlock = (rowNode: number, colNode: number, data: readonly number[]): void => {
      const r0: number = elim.starts[rowNode]!;
      const c0: number = elim.starts[colNode]!;
      const h: number = sizes[rowNode]!;
      const w: number = sizes[colNode]!;
      for (let r: number = 0; r < h; ++r)
        for (let c: number = 0; c < w; ++c)
          dense[r0 + r]![c0 + c] = data[r * w + c]!;
    };
    fillBlock(0, 0, [5, 0.2, -0.1, 0.1, 4, 0.3, -0.2, 0.2, 6]);
    fillBlock(1, 1, [0.5, 0.05, -0.05, 0.4]);
    fillBlock(2, 2, [4.5, -0.1, 0.2, 0.15, 5.5, -0.2, 0.1, 0.3, 3.5]);
    fillBlock(0, 1, [1, 0, 0, 1, -0.5, 0.5]);
    fillBlock(1, 0, [1.2, -0.1, -0.4, 0.1, 0.9, 0.6]);
    fillBlock(1, 2, [-0.8, 0.2, 0.1, 0.3, -0.9, 0.4]);
    fillBlock(2, 1, [-0.7, 0.3, 0.2, -1.0, 0.15, 0.35]);
    fillBlock(0, 2, [0.2, 0, -0.1, 0, 0.3, 0.1, -0.05, 0.1, 0.25]);
    fillBlock(2, 0, [0.1, 0.05, 0, -0.05, 0.2, 0.05, 0.05, -0.1, 0.15]);

    const xTrue: Float64Array = Float64Array.of(1.5, -0.75, 2.25, -1.0, 0.5, 0.8, -1.2, 0.4);
    const rhs: Float64Array = new Float64Array(n);
    for (let r: number = 0; r < n; ++r) {
      let sum: number = 0;
      for (let c: number = 0; c < n; ++c) sum += dense[r]![c]! * xTrue[c]!;
      rhs[r] = sum;
    }

    const packValues = (): Float64Array => {
      const values: Float64Array = new Float64Array(elim.numbers);
      for (let rNode: number = 0; rNode < sizes.length; ++rNode) {
        for (let cNode: number = 0; cNode < sizes.length; ++cNode) {
          const offset: number | undefined = elim.offsets.get(rNode * sizes.length + cNode);
          if (offset === undefined) continue;
          const r0: number = elim.starts[rNode]!;
          const c0: number = elim.starts[cNode]!;
          const h: number = sizes[rNode]!;
          const w: number = sizes[cNode]!;
          for (let r: number = 0; r < h; ++r)
            for (let c: number = 0; c < w; ++c)
              values[offset + r * w + c] = dense[r0 + r]![c0 + c]!;
        }
      }
      return values;
    };

    const scratch: Float64Array = new Float64Array(elim.maxBlock ?? 9);
    const solFast: Float64Array = rhs.slice();
    assert.equal(eliminateBlocks(elim, packValues(), solFast, scratch), true);
    for (let i: number = 0; i < n; ++i)
      assert.ok(Math.abs(solFast[i]! - xTrue[i]!) < 1e-12, `fast[${i}]: ${solFast[i]} vs ${xTrue[i]}`);

    // Fallback Map path (when flat tables omitted) must match identically.
    const solFallback: Float64Array = rhs.slice();
    const mapOnly = {
      sizes: elim.sizes,
      starts: elim.starts,
      unknowns: elim.unknowns,
      order: elim.order,
      later: elim.later,
      offsets: elim.offsets,
      numbers: elim.numbers,
      work: elim.work,
    };
    assert.equal(eliminateBlocks(mapOnly, packValues(), solFallback), true);
    for (let i: number = 0; i < n; ++i)
      assert.ok(Math.abs(solFast[i]! - solFallback[i]!) < 1e-13, `parity[${i}]: ${solFast[i]} vs ${solFallback[i]}`);
  });

  test("rejects singular duplicate-row one-node systems on both flat and Map paths", (): void => {
    const elim = prepareElimination([3], [false], []);
    const singular: readonly number[] = [49, 1, 0, 49, 1, 0, 0, 0, 1];
    assert.equal(eliminateBlocks(elim, Float64Array.from(singular), Float64Array.of(1, 2, 3)), false);
    const mapOnly = {
      sizes: elim.sizes,
      starts: elim.starts,
      unknowns: elim.unknowns,
      order: elim.order,
      later: elim.later,
      offsets: elim.offsets,
      numbers: elim.numbers,
      work: elim.work,
    };
    assert.equal(eliminateBlocks(mapOnly, Float64Array.from(singular), Float64Array.of(1, 2, 3)), false);
  });

  test("regression guard E: uniform 3-wide chains pack linearly and flat solve makes zero offsets.get calls", (): void => {
    for (const chainLength of [4, 8, 16]) {
      const sizes: number[] = Array.from({ length: chainLength }, () => 3);
      const conditions: boolean[] = Array.from({ length: chainLength }, () => false);
      const joints: [number, number][] = Array.from({ length: chainLength - 1 }, (_, i) => [i, i + 1]);
      const elim = prepareElimination(sizes, conditions, joints);
      assert.equal(elim.numbers, (3 * chainLength - 2) * 9);
      assert.equal(elim.laterNodes!.length, chainLength - 1);
      assert.equal(elim.schurDest!.length, chainLength - 1);
      assert.equal(elim.work, 108 * (chainLength - 1) + 27);

      const n: number = elim.unknowns;
      const dense: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i: number = 0; i < chainLength; ++i) {
        const at: number = 3 * i;
        dense[at]![at] = 8;
        dense[at + 1]![at + 1] = 7;
        dense[at + 2]![at + 2] = 9;
        dense[at]![at + 1] = 0.2;
        dense[at + 1]![at] = -0.1;
        if (i + 1 < chainLength) {
          const next: number = 3 * (i + 1);
          for (let k: number = 0; k < 3; ++k) {
            dense[at + k]![next + k] = -1.2;
            dense[next + k]![at + k] = -0.9;
          }
        }
      }
      const xTrue: Float64Array = Float64Array.from({ length: n }, (_, i) => (i % 5) - 2 + 0.25);
      const rhs: Float64Array = new Float64Array(n);
      for (let r: number = 0; r < n; ++r) {
        let sum: number = 0;
        for (let c: number = 0; c < n; ++c) sum += dense[r]![c]! * xTrue[c]!;
        rhs[r] = sum;
      }
      const pack = (): Float64Array => {
        const vals: Float64Array = new Float64Array(elim.numbers);
        for (let r: number = 0; r < chainLength; ++r)
          for (let c: number = 0; c < chainLength; ++c) {
            const off: number | undefined = elim.offsets.get(r * chainLength + c);
            if (off === undefined) continue;
            for (let a: number = 0; a < 3; ++a)
              for (let b: number = 0; b < 3; ++b)
                vals[off + 3 * a + b] = dense[3 * r + a]![3 * c + b]!;
          }
        return vals;
      };
      const packedValues: Float64Array = pack();

      let flatMapGets: number = 0;
      const countedOffsets: ReadonlyMap<number, number> = {
        ...elim.offsets,
        get size() { return elim.offsets.size; },
        get(key: number): number | undefined {
          ++flatMapGets;
          return elim.offsets.get(key);
        },
        has: (key: number) => elim.offsets.has(key),
        entries: () => elim.offsets.entries(),
        keys: () => elim.offsets.keys(),
        values: () => elim.offsets.values(),
        forEach: (cb, thisArg) => elim.offsets.forEach(cb, thisArg),
        [Symbol.iterator]: () => elim.offsets[Symbol.iterator](),
      };
      const solFast: Float64Array = rhs.slice();
      assert.equal(
        eliminateBlocks({ ...elim, offsets: countedOffsets }, packedValues.slice(), solFast, new Float64Array(elim.maxBlock ?? 9)),
        true,
      );
      assert.equal(flatMapGets, 0, "flat elimination must not call offsets.get");

      let fallbackMapGets: number = 0;
      const countedFallbackOffsets: ReadonlyMap<number, number> = {
        ...countedOffsets,
        get(key: number): number | undefined {
          ++fallbackMapGets;
          return elim.offsets.get(key);
        },
      };
      const solMap: Float64Array = rhs.slice();
      assert.equal(
        eliminateBlocks(
          {
            sizes: elim.sizes,
            starts: elim.starts,
            unknowns: elim.unknowns,
            order: elim.order,
            later: elim.later,
            offsets: countedFallbackOffsets,
            numbers: elim.numbers,
            work: elim.work,
          },
          packedValues.slice(),
          solMap,
        ),
        true,
      );
      assert.ok(fallbackMapGets > 0, "Map fallback must query offsets.get");
      for (let i: number = 0; i < n; ++i) {
        assert.ok(Math.abs(solFast[i]! - xTrue[i]!) < 1e-12);
        assert.ok(Math.abs(solFast[i]! - solMap[i]!) < 1e-12);
      }
    }
  });
});
