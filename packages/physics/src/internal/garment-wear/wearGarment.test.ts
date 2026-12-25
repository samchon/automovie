import type { IAutoMovieGarmentCut, IAutoMovieGarmentSupport } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeGarment } from "./placeGarment";
import { wearGarment } from "./wearGarment";

const point = { x: 0, y: 0 };
const fabric: IAutoMovieGarmentSupport["fabric"] = {
  id: "sheet", density: 2, thickness: 0.001, warp: 200, weft: 200, shear: 20, bending: 1e-5, damping: 0.05,
};
/** A square of cloth of 10 cm in four triangles about its middle. */
const flat = [{ x: -0.05, y: -0.05 }, { x: 0.05, y: -0.05 }, { x: 0.05, y: 0.05 }, { x: -0.05, y: 0.05 }, point];
const patch: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [{ id: "patch", grain: { x: 0, y: 1 }, edges: [] }] }, outlines: [], solution: {}, seams: [],
  density: 2, holds: [], sites: [], folds: [], overlays: [], closures: [],
  // The piece lies level, two centimetres above its support.
  placements: { patch: { pivot: point, translation: { x: 0, y: 0.02, z: 0 }, turn: { x: -90, y: 0, z: 0 } } },
  topology: {
    flat, panels: flat.map(() => "patch"), particles: [0, 1, 2, 3, 4], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
    masses: [1, 1, 1, 1, 2].map((share) => (share * 2 * 0.01) / 6), seams: [], rims: [],
  },
};
/** A block of 40 cm whose top is level at the origin. */
const block = {
  positions: [-0.2, 0.2].flatMap((x) => [-0.4, 0].flatMap((y) => [-0.2, 0.2].flatMap((z) => [x, y, z]))),
  indices: [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3],
  joints: {},
};
const support: IAutoMovieGarmentSupport = { wearer: block, at: { x: 0, y: 0, z: 0 }, clearance: 0.002, stretch: 0.1, fabric };
const left = { x: 1, y: 0, z: 0 };

/** Axes of all that is told of a garment. */
function told(cut: IAutoMovieGarmentCut, given: Partial<IAutoMovieGarmentSupport>): string[] {
  const result = wearGarment(cut, { ...support, ...given }, left);
  return result.success ? [] : [...new Set(result.errors.map(({ axis }) => axis))];
}

test("a patch comes to rest on what lies below it, at the distance that it keeps", (): void => {
  const { value } = wearGarment(patch, support, left);
  assert.ok(value);
  // The clearance, to within the share of the thickness to which its places are asked.
  for (let i: number = 0; i < 5; ++i) {
    const y: number = value.positions[3 * i + 1]!;
    assert.ok(y >= 0.002 && y <= 0.002 + fabric.thickness, `${i}: ${y}`);
  }
});

test("a garment that finds nothing to hang on is given with a warning that tells how fast it moves", (): void => {
  const away = { ...block, positions: block.positions.map((value, k) => (k % 3 === 1 ? value - 10 : value)) };
  const result = wearGarment(patch, { ...support, wearer: away }, left);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  assert.equal(result.value.positions.length, 15);
  assert.ok(result.warnings?.some(({ severity, reason }) => severity === "warning" && /metres per second/u.test(reason)));
});

test("a time to hang that is stated bounds the way of the cloth, and one of nothing is told", (): void => {
  const away = { ...block, positions: block.positions.map((value, k) => (k % 3 === 1 ? value - 10 : value)) };
  // In a twentieth of a second it falls by about 12 mm, less than its size, so it is given as it stands then.
  const { value } = wearGarment(patch, { ...support, wearer: away, moves: { weight: 0.05 } }, left);
  assert.ok(value);
  const fallen: number = 0.02 - value.positions[13]!;
  assert.ok(fallen > 0.005 && fallen < 0.02, `${fallen}`);
  assert.ok(told(patch, { moves: { stitches: 0 } }).includes("moves.stitches"));
});

test("a garment that closes asks which closures are shut, and is worn all the same", (): void => {
  const closed: IAutoMovieGarmentCut = {
    ...patch,
    closures: ["low", "high"].map((id) => ({ id, left: { panel: "patch", point }, right: { panel: "patch", point } })),
  };
  assert.ok(told(closed, {}).includes("fastened"));
  assert.ok(told(closed, { fastened: ["low", "side"] }).includes("fastened"));
  assert.ok(!told(closed, { fastened: ["low"] }).includes("fastened"));
  assert.ok(!told(closed, { fastened: [] }).includes("fastened"));
  assert.ok(wearGarment(closed, support, left).value);
});

test("a cloth of another weight, a clearance inside of it and a negative stretch are told beside a worn garment", (): void => {
  const given = { ...support, fabric: { ...fabric, density: 3 }, clearance: 0, stretch: -1 };
  const result = wearGarment(patch, given, left);
  assert.ok(!result.success);
  const axes: readonly string[] = result.errors.map(({ axis }) => axis);
  for (const axis of ["fabric.density", "clearance", "stretch"]) assert.ok(axes.includes(axis), axis);
  assert.equal(result.value?.positions.length, 15);
});

test("a garment that is only cut is not worn", (): void => {
  const result = wearGarment({ ...patch, density: null, topology: null }, support, left);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map(({ axis }) => axis), ["density"]);
});

test("a piece turns about the garment's Y, X and Z axes in that order", () => {
  /** Where one metre below and one metre beside the pivot go, as metres to the left, up and to the front. */
  const turned = (turn: IAutoMovieGarmentCut.IPlacement["turn"]): number[] => {
    // The wearer's left is +X, so the front is +Z.
    const placed = placeGarment({ flat: [{ x: 1, y: 1 }, { x: 2, y: 2 }], panels: ["sleeve", "sleeve"] },
      { sleeve: { pivot: { x: 1, y: 2 }, translation: { x: 0, y: 0, z: 0 }, turn } }, { x: 0, y: 0, z: 0 }, left);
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

test("a piece that starts deep inside the body is told by its own name", (): void => {
  const buried: IAutoMovieGarmentCut = {
    ...patch, placements: { patch: { ...patch.placements["patch"]!, translation: { x: 0, y: -0.2, z: 0 } } },
  };
  const result = wearGarment(buried, support, left);
  assert.ok(!result.success);
  assert.ok(result.value);
  assert.ok(result.errors.some(({ axis, reason }) => axis === "pieces[patch].placement" && /inside the body/u.test(reason)));
});

test("a piece asks its wearer for the ring that it goes round, and begins flat without it", (): void => {
  const blanket: IAutoMovieGarmentCut = { ...patch, placements: { patch: { ...patch.placements["patch"]!, around: "barrel" } } };
  const result = wearGarment(blanket, support, left);
  assert.ok(!result.success);
  assert.ok(result.value);
  assert.ok(result.errors.some(({ axis, reason }) => axis === "pieces[patch].placement.around" && reason.includes("no ring \"barrel\"")));
});
