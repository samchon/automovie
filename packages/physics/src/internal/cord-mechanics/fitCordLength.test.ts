import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsCordMechanics as Cord } from "../../services/AutoMoviePhysicsCordMechanics";

test("only a stretchable positive span can be shorter than its anchor separation", () => {
  const line = { length: 2, before: 0.5, after: 0.5, apart: 3 };
  assert.deepEqual(Cord.fitLength({ ...line, stretchable: false }),
    { short: true, left: 1, free: 3, whole: 4 });
  assert.deepEqual(Cord.fitLength({ ...line, stretchable: true }),
    { short: false, left: 1, free: 1, whole: 2 });
  assert.deepEqual(Cord.fitLength({ ...line, length: 1, stretchable: true }),
    { short: true, left: 0, free: 3, whole: 4 });
  assert.equal(Cord.density({ mass: 2, spread: 1, length: line.length }), 1.5);
});

test("rejects negative, non-finite and overflowing fitLength and density inputs", () => {
  const valid = { length: 2, before: 0.5, after: 0.5, apart: 1, stretchable: false };
  for (const bad of [
    { ...valid, length: -1 },
    { ...valid, before: NaN },
    { ...valid, after: Infinity },
    { ...valid, apart: -0.1 },
    { ...valid, length: 0, before: Number.MAX_VALUE, apart: Number.MAX_VALUE },
  ])
    assert.throws(() => Cord.fitLength(bad), RangeError);

  for (const bad of [
    { mass: -1, spread: 0, length: 1 },
    { mass: 1, spread: -0.5, length: 1 },
    { mass: 1, spread: 0, length: 0 },
    { mass: 1, spread: 0, length: -2 },
    { mass: NaN, spread: 0, length: 1 },
    { mass: 1, spread: Infinity, length: 1 },
    { mass: Number.MAX_VALUE, spread: 0, length: 0.5 },
  ])
    assert.throws(() => Cord.density(bad), RangeError);
});
