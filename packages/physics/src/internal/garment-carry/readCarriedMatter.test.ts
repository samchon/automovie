import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type { IAutoMovieGarmentFabric } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { writeGarmentSheet } from "../garment-wear/writeGarmentSheet";
import { readCarriedMatter } from "./readCarriedMatter";

const cotton: IAutoMovieGarmentFabric = {
  id: "cotton", density: 0.2, thickness: 0.001, friction: 0.4,
  warp: 800, weft: 600, shear: 30, bending: 2e-5, damping: 0.01,
};
const leather: IAutoMovieGarmentFabric = {
  id: "leather", density: 0.9, thickness: 0.002, friction: 0.6,
  warp: 5000, weft: 4000, shear: 900, bending: 4e-3, damping: 0.02,
};

/** One square metre of each cloth, two triangles a panel, with the ply counts given by triangle. */
function dressed(stacks: readonly number[], faces: readonly number[] | undefined, override = true) {
  const square = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  const flat = [...square, ...square.map(({ x, y }) => ({ x: x + 2, y }))];
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
  const panels = flat.map((_, i) => (i < 4 ? "own" : "other"));
  const thickness = AutoMovieGeometryGarment.measureThickness(
    { panels, indices } as Parameters<typeof AutoMovieGeometryGarment.measureThickness>[0],
    { panels: [{ id: "own" }, { id: "other", fabric: override ? leather : undefined }] } as unknown as Parameters<typeof AutoMovieGeometryGarment.measureThickness>[1],
    cotton.thickness,
  );
  if (override) assert.deepEqual(Array.from(thickness.faces!), [0.001, 0.001, 0.002, 0.002]);
  else assert.equal(thickness.faces, undefined);
  assert.equal(thickness.maximum, override ? 0.002 : cotton.thickness);
  assert.equal(thickness.stacks, undefined);
  const masses = new Array<number>(8).fill(0);
  for (let face = 0; face < 4; ++face) {
    const density = !override || face < 2 ? cotton.density : leather.density;
    // Each corner takes a third of its triangle, half a square metre, at its ply count.
    for (let corner = 0; corner < 3; ++corner) masses[indices[3 * face + corner]!]! += (stacks[face]! * density) / 6;
  }
  const positions = flat.flatMap(({ x, y }) => [x, y, 0]);
  return writeGarmentSheet(
    { pattern: {} } as unknown as Parameters<typeof writeGarmentSheet>[0],
    { flat, particles: flat.map((_, i) => i), indices, masses, panels } as unknown as Parameters<typeof writeGarmentSheet>[1],
    cotton,
    positions,
    "dressed",
    undefined,
    [],
    (faces === undefined ? thickness : { base: cotton.thickness, stacks, faces }) as unknown as Parameters<typeof writeGarmentSheet>[7],
    new Map([
      ["own", { fabric: undefined, x: 1, y: 0 }],
      ["other", { fabric: override ? leather : undefined, x: 1, y: 0 }],
    ]) as unknown as Parameters<typeof writeGarmentSheet>[8],
  );
}

const MATTER = ["thickness", "density", "stretch", "across", "shear", "bend"] as const;

/** The measured values of each triangle: those of its run, and those of the sheet where no run names them. */
function measured(
  sheet: { readonly panels?: readonly object[] },
): readonly (readonly unknown[])[] {
  const base = sheet as Record<string, unknown>;
  const runs = (sheet.panels ?? []) as readonly (Record<string, unknown> & { from: number; count: number })[];
  return Array.from({ length: 4 }, (_, face) => {
    const run = runs.find(({ from, count }) => face >= from && face < from + count);
    return MATTER.map((key) => {
      const value = (run ?? base)[key] ?? base[key];
      return key === "density" ? Math.round((value as number) * 1e12) / 1e12 : value;
    });
  });
}

test("all-base panels need neither face thickness nor ply arrays before or after an override", () => {
  const expected = Array.from({ length: 4 }, () => [0.001, 0.2, 800, 600, 30, 2e-5]);
  const base = () => measured(dressed([1, 1, 1, 1], undefined, false));
  assert.deepEqual(base(), expected);
  assert.deepEqual(measured(readCarriedMatter(cotton, undefined, undefined)), expected);
  assert.equal(measured(dressed([1, 1, 1, 1], undefined))[2]![0], leather.thickness);
  assert.deepEqual(base(), expected);
});

test("a panel has the same matter when it is dressed and when it is carried", (): void => {
  const carried = readCarriedMatter(cotton, [{ from: 2, count: 2, fabric: leather }], undefined);
  assert.deepEqual(measured(carried), measured(dressed([1, 1, 1, 1], undefined)));
  assert.deepEqual(measured(carried)[0], [0.001, 0.2, 800, 600, 30, 2e-5]);
  assert.deepEqual(measured(carried)[2], [0.002, 0.9, 5000, 4000, 900, 4e-3]);
  assert.equal(carried.material, "cotton");
  assert.equal(carried.retardation, 0.01);
  const own = carried.panels![0]!;
  assert.deepEqual([own.material, own.retardation, own.friction], ["leather", 0.02, 0.6]);
  const run = dressed([1, 1, 1, 1], undefined).panels![0]!;
  assert.deepEqual([run.material, run.retardation, run.friction], ["leather", 0.02, 0.6]);
});

test("plies add the same mass and stiffness on both paths", (): void => {
  const stacks = [2, 2, 2, 1];
  const faces = [0.002, 0.002, 0.004, 0.002];
  const carried = readCarriedMatter(
    cotton,
    [{ from: 2, count: 2, fabric: leather }],
    { base: cotton.thickness, faces, stacks: Float64Array.from(stacks) },
  );
  assert.deepEqual(measured(carried), measured(dressed(stacks, faces)));
  // Two plies of cotton are twice as heavy and as stiff in the sheet, and four times as stiff in bending.
  assert.deepEqual(measured(carried)[0], [0.002, 0.4, 1600, 1200, 60, 8e-5]);
});
