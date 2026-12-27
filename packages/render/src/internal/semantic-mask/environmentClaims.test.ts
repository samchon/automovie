import type { IAutoMovieSpaceLayer } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { environmentClaims } from "./environmentClaims";

/** One flat with a door and a wall piece between two rooms, and a slab under one. */
const layer: IAutoMovieSpaceLayer = {
  id: "house",
  units: [{ id: "flat", spaces: ["storey"] }],
  spaces: [
    { id: "storey", kind: "storey", parent: null, cells: [] },
    { id: "hall", kind: "room", parent: "storey", cells: [] },
    { id: "den", kind: "room", parent: "storey", cells: [] },
  ],
  boundaries: [{ id: "wall", kind: "wall", spaces: ["hall", "den"], elements: ["wall/0"] }],
  openings: [
    { id: "door", kind: "door", boundary: "wall", fill: "door" },
    { id: "gap", kind: "arch", boundary: "wall", fill: null },
  ],
  connectors: [{ id: "door", kind: "passage", spaces: ["hall", "den"], elements: ["door"] }],
  elements: [
    { id: "wall/0", kind: "wall", space: null },
    { id: "door", kind: "door", space: "hall" },
    { id: "floor", kind: "floor", space: "den" },
  ],
};

test("a pixel of a placed thing leads over its opening, wall and room to the unit", () => {
  const owned: Set<string> = new Set();
  const claims = environmentClaims(layer, owned);
  const chain = (id: string | null): string[] =>
    id === null ? [] : [id, ...chain(claims.find((claim) => claim.id === id)!.owner)];
  const above = ["space:house/hall", "space:house/storey", "unit:house/flat"];
  assert.deepEqual(chain("element:house/door"), ["element:house/door", "opening:house/door", "boundary:house/wall", ...above]);
  assert.deepEqual(chain("element:house/wall/0"), ["element:house/wall/0", "boundary:house/wall", ...above]);
  assert.deepEqual(chain("element:house/floor"), ["element:house/floor", "space:house/den", ...above.slice(1)]);
  assert.deepEqual(chain("opening:house/gap").slice(0, 2), ["opening:house/gap", "boundary:house/wall"]);
});

test("each element is painted by the placement of its name, and nothing else paints", () => {
  const owned: Set<string> = new Set();
  const claims = environmentClaims(layer, owned);
  assert.deepEqual([...owned], ["house/wall/0", "house/door", "house/floor"]);
  assert.deepEqual(claims.flatMap(({ nodes }) => nodes), [...owned]);
  assert.ok(claims.every(({ kind, nodes }) => (kind === "element") === (nodes.length > 0)));
});
