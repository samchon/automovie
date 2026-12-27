import assert from "node:assert/strict";
import { test } from "vitest";

import { meetPieces } from "./meetPieces";

const [first, second]: readonly (readonly [number, number])[] = [[0, 1], [2, 3]];

test("two thin pieces that change sides in one step meet on the way", (): void => {
  const before: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, 1, -1, 0, 1, 1);
  const after: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, -3, -1, 0, -3, 1);
  const share: number | null = meetPieces(before, after, first, second, 0.001);
  assert.ok(share !== null && Math.abs(share - 0.999 / 4) < 1e-5, `share ${share}`);
  // The same with both carried along by a way that they share.
  function carry(all: Float64Array, far: number): Float64Array {
    return all.map((value, k) => value + (k % 3 === 1 ? far : 0));
  }
  const carried: number | null = meetPieces(before, carry(after, 7), first, second, 0.001);
  assert.ok(carried !== null && Math.abs(carried - share) < 1e-9);
});

test("pieces that go past each other or along each other stay apart", (): void => {
  const before: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 1.1, 1, -1, 1.1, 1, 1);
  const after: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 1.1, -1, -1, 1.1, -1, 1);
  assert.equal(meetPieces(before, after, first, second, 0.09), null);
  assert.ok(meetPieces(before, after, first, second, 0.11) !== null, "wider ones touch at the end");
  assert.equal(meetPieces(before, before, first, second, 0.5), null, "nothing moves");
  assert.equal(meetPieces(before, before, first, second, 1.5), 0, "too near from the begin");
});

test("pieces that must come nearer than a share of the way can tell end the search at once", (): void => {
  // Perpendicular pieces, the second going from +2 to -2: behind the first look the free way is less
  // than the last digit of the share, so no further look could carry them on.
  const before: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, 2, -1, 0, 2, 1);
  const after: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, -2, -1, 0, -2, 1);
  // Each look reads where the first point begins twice, and the way of the ends reads it twice before.
  let reads: number = 0;
  const counted: Float64Array = new Proxy(before, {
    get: (all, key) => {
      if (key === "0") ++reads;
      return Reflect.get(all, key, all);
    },
  });
  const hit: number | null = meetPieces(counted, after, first, second, 3 * 2 ** -54);
  assert.ok(reads <= 2 + 2 * 3, `expected at most 3 looks, got ${reads} readings`);
  assert.ok(hit !== null && hit >= 0.5 - 2 ** -53 && hit <= 0.5, `share ${hit}`);
});
