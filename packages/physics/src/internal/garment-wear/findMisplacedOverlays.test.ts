import assert from "node:assert/strict";
import { test } from "vitest";

import { findMisplacedOverlays } from "./findMisplacedOverlays";

test("a piece that is sewn onto the outer face has to start on that side", (): void => {
  const corners = [[0, 0], [0.1, 0], [0, 0.1]] as const;
  let visits: number = 0;
  const topology = {
    indices: [0, 1, 2, 3, 4, 5],
    overlays: [{ id: "patch", side: "outer" as const, above: [3, 4, 5], below: [0, 1, 2] }],
  };
  // Both overlays ask for the first face of the second triangle.
  const folded = {
    indices: [0, 1, 2, 3, 4, 5],
    overlays: ["one", "two"].map((id) => ({ id, side: "inner" as const, above: [0, 1, 2], below: [3, 4, 5] })),
  };
  Object.defineProperty(folded.indices, 0, { get() { ++visits; return 0; } });
  for (const height of [0.01, -0.01]) {
    const start: number[] = [0, height].flatMap((z) => corners.flatMap(([x, y]) => [x, y, z]));
    assert.equal(findMisplacedOverlays(topology, start).length, height > 0 ? 0 : 1);
    visits = 0;
    assert.deepEqual(findMisplacedOverlays(folded, start).map(({ id }) => id), height > 0 ? [] : ["one", "two"]);
    assert.equal(visits, 1);
    findMisplacedOverlays({ indices: folded.indices }, start);
    assert.equal(visits, 1);
  }
});
