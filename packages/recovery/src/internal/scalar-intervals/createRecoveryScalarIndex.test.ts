import assert from "node:assert/strict";
import { test } from "vitest";
import { createRecoveryScalarIndex } from "./createRecoveryScalarIndex";

const triangles: readonly (readonly [number, number, number])[] = [[0, 1, 2], [3, 4, 5]];
const heights: readonly number[] = [0, 1, 2, 1, 1, 1];

test("includes tied face endpoints in cuts while excluding them from open slabs", (): void => {
  // Face zero spans [0, 2]. Face one lies at 1, an open slab endpoint.
  const index = createRecoveryScalarIndex(triangles, heights);
  assert.deepEqual(
    [index.cut(0), index.cut(1), index.cut(2), index.cut(100), index.slab(0, 1), index.slab(0, 2)],
    [[0], [0, 1], [0], [], [0], [0, 1]],
  );
});

test("sorts hits by original face ordinal and owns every result across shuffled reads", (): void => {
  const index = createRecoveryScalarIndex(
    [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]],
    [3, 4, 5, 0, 2, 5, 3, 3, 3, 2, 3, 4],
  );
  const tied = index.cut(3);
  assert.deepEqual(index.slab(3, 4), [0, 1, 3]);
  assert.deepEqual(index.cut(5), [0, 1]);
  assert.deepEqual(index.cut(3), [0, 1, 2, 3]);
  assert.notEqual(index.cut(3), tied);
  assert.deepEqual(tied, [0, 1, 2, 3]);
});

test("rejects an empty height chart, an unknown face address and a reversed slab", (): void => {
  assert.throws(() => createRecoveryScalarIndex(triangles, []), /Scalar heights are required/);
  assert.throws(
    () => createRecoveryScalarIndex([[0, 6, 2]], heights),
    /Face addresses do not align with scalar heights/,
  );
  const index = createRecoveryScalarIndex(triangles, heights);
  assert.throws(() => index.slab(2, 1), /Ordered scalar query required/);
  assert.throws(() => index.slab(1, 1), /Ordered scalar query required/);
});

test("reads triangles and heights only at preparation and matches brute-force scan across non-power-of-two counts and signed zero", (): void => {
  for (const count of [0, 1, 3, 5, 17, 129]) {
    const rawHeights: number[] = count === 0 ? [0] : [];
    const rawTriangles: [number, number, number][] = [];
    for (let i: number = 0; i < count; ++i) {
      const base: number = i * 3;
      const a: number = i % 7 === 0 ? -0 : ((i * 13) % 29) - 10;
      const b: number = a + (i % 5);
      const c: number = a + ((i * 3) % 7) - 2;
      rawHeights.push(a, b, c);
      rawTriangles.push([base, base + 1, base + 2]);
    }
    let triangleReads: number = 0;
    let heightReads: number = 0;
    const countedTriangles: readonly (readonly [number, number, number])[] = new Proxy(rawTriangles, {
      get(target: [number, number, number][], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++triangleReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const countedHeights: readonly number[] = new Proxy(rawHeights, {
      get(target: number[], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++heightReads;
        return Reflect.get(target, prop, receiver);
      },
    });

    const index = createRecoveryScalarIndex(countedTriangles, countedHeights);
    const preparedTriReads: number = triangleReads;
    const preparedHeightReads: number = heightReads;
    assert.equal(preparedTriReads, count);
    assert.equal(preparedHeightReads, count * 3);

    const cuts: readonly number[] = [-20, -10, -0, 0, 3.5, 10, 25];
    const slabs: readonly (readonly [number, number])[] = [
      [-15, -5],
      [-0, 1],
      [0, 5],
      [2, 2.5],
      [10, 30],
    ];
    for (const level of [...cuts, ...[...cuts].reverse()]) {
      const expected: number[] = [];
      for (let ti: number = 0; ti < rawTriangles.length; ++ti) {
        const [i0, i1, i2] = rawTriangles[ti]!;
        const lo: number = Math.min(rawHeights[i0]!, rawHeights[i1]!, rawHeights[i2]!);
        const hi: number = Math.max(rawHeights[i0]!, rawHeights[i1]!, rawHeights[i2]!);
        if (lo <= level && hi >= level) expected.push(ti);
      }
      assert.deepEqual(index.cut(level), expected, `count=${count} cut(${level})`);
    }
    for (const [before, after] of [...slabs, ...[...slabs].reverse()]) {
      const expected: number[] = [];
      for (let ti: number = 0; ti < rawTriangles.length; ++ti) {
        const [i0, i1, i2] = rawTriangles[ti]!;
        const lo: number = Math.min(rawHeights[i0]!, rawHeights[i1]!, rawHeights[i2]!);
        const hi: number = Math.max(rawHeights[i0]!, rawHeights[i1]!, rawHeights[i2]!);
        if (hi > before && lo < after) expected.push(ti);
      }
      assert.deepEqual(index.slab(before, after), expected, `count=${count} slab(${before}, ${after})`);
    }
    // Work-count guard: zero reads of source triangles or heights during queries.
    assert.equal(triangleReads, preparedTriReads);
    assert.equal(heightReads, preparedHeightReads);
  }
});
