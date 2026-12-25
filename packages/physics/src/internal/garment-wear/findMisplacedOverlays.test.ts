import assert from "node:assert/strict";
import { test } from "vitest";

import { findMisplacedOverlays } from "./findMisplacedOverlays";

test("a piece that is sewn onto the outer face has to start on that side", (): void => {
  const corners = [[0, 0], [0.1, 0], [0, 0.1]] as const;
  const topology = {
    indices: [0, 1, 2, 3, 4, 5],
    overlays: [{ id: "patch", side: "outer" as const, above: [3, 4, 5], below: [0, 1, 2] }],
  };
  for (const height of [0.01, -0.01]) {
    const start: number[] = [0, height].flatMap((z) => corners.flatMap(([x, y]) => [x, y, z]));
    assert.equal(findMisplacedOverlays(topology, start).length, height > 0 ? 0 : 1);
  }
});
