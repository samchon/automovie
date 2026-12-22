import type { IAutoMovieGarmentCut, IAutoMovieGarmentSupport } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { wearGarment } from "./wearGarment";

const point = { x: 0, y: 0 };
const cut: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], density: 1, holds: [], sites: [],
  folds: [], overlays: [], placements: {},
  closures: ["low", "high"].map((id) => ({ id, left: { panel: "a", point }, right: { panel: "b", point } })),
  topology: { flat: [], panels: [], particles: [], indices: [], masses: [], seams: [], rims: [] },
};

/** Axes that a wearer with these shut closures is refused on, beside a cloth of another density. */
function refusals(fastened?: readonly string[]): string[] {
  const support: IAutoMovieGarmentSupport = {
    wearer: { positions: [], indices: [], joints: {} }, at: { x: 0, y: 0, z: 0 }, clearance: 1, stretch: 0,
    fabric: { id: "sheet", density: 2, thickness: 0.001, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 },
    ...(fastened && { fastened }),
  };
  const result = wearGarment(cut, support, { x: 1, y: 0, z: 0 });
  assert.ok(!result.success);
  return result.errors.map(({ axis }) => axis);
}

test("a garment that closes asks which closures are shut, and knows its own only", () => {
  assert.deepEqual(refusals(), ["fabric.density", "fastened"]);
  assert.deepEqual(refusals(["low", "side"]), ["fabric.density", "fastened"]);
  assert.deepEqual(refusals(["low", "high"]), ["fabric.density"]);
  assert.deepEqual(refusals([]), ["fabric.density"]);
});
