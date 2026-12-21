import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measureGarmentOpening } from "./measureGarmentOpening";

describe("measureGarmentOpening", (): void => {
  // Two pieces whose seam draws 0-2 and 1-3 together; 1-3 lies further apart.
  const topology = {
    particles: [0, 1, 2, 3],
    flat: [{ x: 0, y: 0 }, { x: 0, y: 0.25 }, { x: 0.5, y: 0 }, { x: 0.5, y: 0.25 }],
    panels: ["front", "front", "back", "back"],
  };
  const pose: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 0.01, 0, 1, 0.03];

  it("names the widest open seam by its first copy's piece and flat place", (): void => {
    const opening = measureGarmentOpening(topology, [[0, 2], [1, 3]], pose);
    assert.deepEqual(opening, { gap: 0.03, place: "\"front\" at (0.000, 0.250)", pair: [1, 3] });
  });

  it("finds nothing open without stitches", (): void => {
    assert.equal(measureGarmentOpening(topology, [], pose), null);
  });
});
