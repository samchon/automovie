import assert from "node:assert/strict";
import { test } from "vitest";

import { measureDoubleArea } from "./measureDoubleArea";

test("twice the area of a tilted triangle is base times height for either winding", () => {
  // From (1, 2, 3) the base runs 3 m along X and 4 m along Y.
  // The last vertex is 2 m directly above the middle of the base.
  const places = Float64Array.of(0, 0, 0, 1, 2, 3, 4, 6, 3, 2.5, 4, 5, 2.5, 4, 3);
  assert.equal(measureDoubleArea(places, 1, 2, 3), 10);
  assert.equal(measureDoubleArea(places, 2, 1, 3), 10);
  assert.equal(measureDoubleArea(places, 2, 3, 1), 10);
  assert.equal(measureDoubleArea(places, 1, 2, 4), 0);
  assert.equal(measureDoubleArea(places, 2, 3, 2), 0);
});
