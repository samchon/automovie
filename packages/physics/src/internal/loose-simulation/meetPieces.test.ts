import assert from "node:assert/strict";
import { test } from "vitest";

import { meetPieces } from "./meetPieces";
import { separatePieces } from "./separatePieces";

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

test("terminates in bounded probes when advancement stalls in binary64 or travel squares overflow", (): void => {
  // Perpendicular segments with second y going +2 to -2 and near = 3 * 2^-54:
  // after probe 1, share = 0.5 - 2^-54 and share + free/4 === share in float64.
  const before: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, 2, -1, 0, 2, 1);
  const after: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, -2, -1, 0, -2, 1);
  let probes: number = 0;
  const hit: number | null = meetPieces(
    before,
    after,
    first,
    second,
    3 * 2 ** -54,
    (a, b, c, d) => {
      ++probes;
      return separatePieces(a, b, c, d);
    },
  );
  assert.ok(probes <= 3, `expected <= 3 probes on stalled linear fixture, got ${probes}`);
  assert.ok(
    hit !== null && hit >= 0.5 - 2 ** -53 && hit <= 0.5,
    `expected conservative hit in [0.5 - 2^-53, 0.5], got ${hit}`,
  );

  // Huge travel whose squared components overflow binary64 (final y = -1e160, near = 1).
  const hugeAfter: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, -1e160, -1, 0, -1e160, 1);
  let hugeProbes: number = 0;
  const hugeHit: number | null = meetPieces(
    before,
    hugeAfter,
    first,
    second,
    1,
    (a, b, c, d) => {
      ++hugeProbes;
      return separatePieces(a, b, c, d);
    },
  );
  assert.ok(hugeProbes <= 128, `expected bounded probes on 1e160 travel, got ${hugeProbes}`);
  assert.ok(hugeHit !== null && Number.isFinite(hugeHit) && hugeHit >= 0 && hugeHit <= 1, `hugeHit=${hugeHit}`);
});
