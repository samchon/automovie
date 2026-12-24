import assert from "node:assert/strict";
import { test } from "vitest";
import { nclose } from "@automovie/config";
import * as THREE from "three";

import { vertexColourMesh } from "../test/render/vertexColourMesh";
import { vertexColourModel } from "../test/render/vertexColourModel";
import { flattenInstancedModel as prepareInstancedModel } from "./flattenInstancedModel";

function flattenInstancedModel(
  ...inputs: Parameters<typeof prepareInstancedModel>
): NonNullable<ReturnType<typeof prepareInstancedModel>["value"]> {
  const result: ReturnType<typeof prepareInstancedModel> = prepareInstancedModel(...inputs);
  assert.ok(result.success);
  return result.value;
}

test("preserves mapped UVs while padding an untextured neighbor on owned geometry", (): void => {
  const mapped: ReturnType<typeof vertexColourMesh> = vertexColourMesh();
  mapped.uvs = [0, 1, 0.5, 0, 1, 1];
  const bare: ReturnType<typeof vertexColourMesh> = vertexColourMesh();
  const flattened: ReturnType<typeof flattenInstancedModel> =
    flattenInstancedModel(vertexColourModel([mapped, bare]));
  try {
    assert.deepEqual(Array.from(flattened.geometry.getAttribute("uv").array),
      [0, 1, 0.5, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    assert.equal(bare.uvs, null);
    assert.deepEqual(flattened.geometry.groups.map(({ start, count }) => [start, count]),
      [[0, 3], [3, 3]]);
  } finally {
    flattened.geometry.dispose();
    for (const material of new Set(flattened.materials)) material.dispose();
  }
});

/**
 * Exercises generated-model RGB lowering and material groups across bare
 * neighboring parts.
 *
 * Scenarios:
 *
 * 1. Mixed colored/bare parts lower authored RGB and white identity channels into
 *    independently specified material spans.
 * 2. All-colored and all-bare populations preserve their distinct output attribute
 *    rules.
 * 3. Ordered input values, numeric fields and original geometry/mesh identities
 *    remain unchanged; returned geometries/materials are retired.
 *
 */
test("lowers authored vertex RGB and white identity channels into separate material spans", (): void => {
  const colored: import("@automovie/interface").IAutoMovieMesh =
    vertexColourMesh();
  const {
    colors: _colors,
    ...bare
  }: import("@automovie/interface").IAutoMovieMesh = colored;
  const model: import("@automovie/interface").IAutoMovieModel =
    vertexColourModel([colored, bare]);
  const before: import("@automovie/interface").IAutoMovieModel =
    structuredClone(model);
  const firstGeometry: (typeof model.parts)[number]["geometry"] =
    model.parts[0]!.geometry;
  const secondGeometry: (typeof model.parts)[number]["geometry"] =
    model.parts[1]!.geometry;
  const mixed: ReturnType<typeof flattenInstancedModel> =
    flattenInstancedModel(model);
  const expectedMixed: number[] = [
    ...colored.colors!,
    ...new Array<number>(9).fill(1),
  ];
  const mixedColors: ArrayLike<number> =
    mixed.geometry.getAttribute("color").array;
  assert.ok(mixedColors.length === expectedMixed.length &&
      Array.from(mixedColors).every((value: number, index: number): boolean =>
        nclose(value, expectedMixed[index]!, 0),
      ),
  );
  assert.deepEqual(mixed.geometry.groups, [
    { start: 0, count: 3, materialIndex: 0 },
    { start: 3, count: 3, materialIndex: 1 },
  ]);
  assert.deepEqual(mixed.materials.map((m: THREE.Material): boolean => m.vertexColors),
    [true, false],
  );
  assert.ok(JSON.stringify(model) === JSON.stringify(before),
  );
  assert.ok(model.parts[0]!.geometry === firstGeometry &&
      model.parts[1]!.geometry === secondGeometry &&
      firstGeometry.type === "mesh" &&
      firstGeometry.mesh === colored &&
      secondGeometry.type === "mesh" &&
      secondGeometry.mesh === bare,
  );
  const all: ReturnType<typeof flattenInstancedModel> = flattenInstancedModel(
    vertexColourModel([colored, colored]),
  );
  const expectedAll: number[] = [...colored.colors!, ...colored.colors!];
  const allColors: ArrayLike<number> = all.geometry.getAttribute("color").array;
  assert.ok(allColors.length === expectedAll.length &&
      Array.from(allColors).every((value: number, index: number): boolean =>
        nclose(value, expectedAll[index]!, 0),
      ),
  );
  const empty: ReturnType<typeof flattenInstancedModel> = flattenInstancedModel(
    vertexColourModel([bare, bare]),
  );
  assert.deepEqual(empty.geometry.hasAttribute("color"),
    false,
  );
  for (const result of [mixed, all, empty]) {
    result.geometry.dispose();
    for (const material of new Set(result.materials)) material.dispose();
  }
});
