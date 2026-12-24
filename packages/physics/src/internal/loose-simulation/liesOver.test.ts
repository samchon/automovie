import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { liesOver } from "./liesOver";

function sheet(index: number, id: string, ...over: readonly string[]): Parameters<typeof liesOver>[0][number] {
  const declared: IAutoMovieRigLooseSheet = {
    type: "sheet", id, over, rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0), triangles: Uint32Array.of(0, 1, 2), thickness: 0.001, density: 1, stretch: 1, shear: 0.4, bend: 0, material: "linen", fixed: [],
  };
  return { index, declared };
}

test("a coat over a shirt over a vest lies over both", (): void => {
  const all = [sheet(0, "vest"), sheet(0, "coat", "shirt"), sheet(0, "shirt", "vest")];
  assert.deepEqual([...liesOver(all)].sort((a, b) => a - b), [3, 5, 6]);
});

test("a tablecloth names a sheet of its own rig alone, and two that name each other are not told apart", (): void => {
  assert.equal(liesOver([sheet(0, "cloth", "pad"), sheet(1, "pad")]).size, 0);
  assert.equal(liesOver([sheet(0, "one", "two"), sheet(0, "two", "one")]).size, 0);
});
