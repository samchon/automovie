import type { IAutoMovieGarmentCut, IAutoMovieGarmentSupport } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeGarment } from "./placeGarment";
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

test("a piece turns about the garment's Y, X and Z axes in that order", () => {
  /** Where one metre below and one metre beside the pivot go, as metres to the left, up and to the front. */
  const turned = (turn: IAutoMovieGarmentCut.IPlacement["turn"]): number[] => {
    // The wearer's left is +X, so the front is +Z.
    const placed = placeGarment({ flat: [{ x: 1, y: 1 }, { x: 2, y: 2 }], panels: ["sleeve", "sleeve"] },
      { sleeve: { pivot: { x: 1, y: 2 }, translation: { x: 0, y: 0, z: 0 }, turn } }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    return Array.from(placed, (value) => Math.round(value * 1e9) / 1e9 + 0);
  };
  assert.deepEqual(turned({ y: 0, z: 0 }), [0, -1, 0, 1, 0, 0]);
  // A hanging sleeve comes forward, and its back half goes with it.
  assert.deepEqual(turned({ x: -90, y: 0, z: 0 }), [0, 0, 1, 1, 0, 0]);
  assert.deepEqual(turned({ x: -90, y: 180, z: 0 }), [0, 0, 1, -1, 0, 0]);
  // Then the shoulder raises what still hangs. A sleeve that is forward stays there.
  assert.deepEqual(turned({ y: 0, z: 90 }), [1, 0, 0, 0, 1, 0]);
  assert.deepEqual(turned({ x: -90, y: 0, z: 90 }), [0, 0, 1, 0, 1, 0]);
});

test("a piece that starts inside the body is refused by its own name and place", () => {
  const side: number = 1;
  const flat = [{ x: 0, y: 0 }, { x: 0.02, y: 0 }, { x: 0, y: 0.02 }];
  const sheets: IAutoMovieGarmentCut = {
    ...cut, closures: [], density: 2,
    pattern: { panels: ["clear", "buried"].map((id) => ({ id, grain: { x: 0, y: 1 }, edges: [] })) },
    placements: Object.fromEntries([["clear", 3], ["buried", 0]].map(([id, z]) => [id, {
      pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: z as number }, turn: { y: 0, z: 0 },
    }])),
    topology: { flat: [...flat, ...flat], panels: ["clear", "clear", "clear", "buried", "buried", "buried"],
      particles: [0, 1, 2, 3, 4, 5], indices: [0, 1, 2, 3, 4, 5], masses: flat.concat(flat).map(() => 1e-4), seams: [], rims: [] },
  };
  // A tetrahedron about the origin, facing out.
  const body = { positions: [side, side, side, side, -side, -side, -side, side, -side, -side, -side, side],
    indices: [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2], joints: {} };
  const result = wearGarment(sheets, { wearer: body, at: { x: 0, y: 0, z: 0 }, clearance: 0.001, stretch: 0.1,
    // Stiff enough that a single triangle bends across no width.
    fabric: { id: "sheet", density: 2, thickness: 0.001, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 },
  }, { x: 1, y: 0, z: 0 });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ axis }) => axis), ["pieces[buried].placement"]);
  assert.match(result.errors[0]!.reason, /inside the body with 3 of its vertices/u);
});

test("a wrapped piece asks its wearer for the joints of the part it goes round", () => {
  const sleeve: IAutoMovieGarmentCut = {
    ...cut, closures: [], density: 2,
    placements: { sleeve: { pivot: point, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 }, around: "leftArm" } },
  };
  const lower = { x: 0.5, y: 0, z: 0 };
  const result = wearGarment(sleeve, {
    wearer: { positions: [], indices: [], joints: { leftUpperArm: { x: 0.2, y: 0, z: 0 }, leftLowerArm: lower } },
    at: { x: 0, y: 0, z: 0 }, clearance: 1, stretch: 0,
    fabric: { id: "sheet", density: 2, thickness: 0.001, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 },
  }, { x: 1, y: 0, z: 0 });
  assert.ok(!result.success);
  assert.deepEqual([...new Set(result.errors.map(({ axis }) => axis))], ["pieces[sleeve].placement.around"]);
  assert.ok(result.errors.some(({ reason }) => reason.endsWith("no joint leftHand")), JSON.stringify(result.errors));
});
