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
