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
