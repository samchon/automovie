import assert from "node:assert/strict";

import type { IGodotScene } from "./IGodotScene";
import type { INativeImport } from "./INativeImport";
import { readExpressionWeight } from "./readExpressionWeight";

/** Measure the default weight of an edited shape in a file without a clip. */
export async function inspectNativeRest(
  { format, files, blender, godot }: INativeImport,
): Promise<void> {
  const weight: number = readExpressionWeight(files);
  const author: IBlenderRest = await blender(["rest"]);
  assert.deepEqual(author.actionRanges, []);
  assert.equal(author.meshes.length, 1);
  assert.equal(author.meshes[0]!.weight, weight);
  // A 0.5 m delta at 3/4 weight moves only the outermost vertex by 3/8 m.
  assert.equal(outermost(author.meshes[0]!.vertices), 1.375);
  // The stock runtime leaves node defaults unapplied. Measure the loss before
  // restoring the serialized value on the same native instance.
  const runtime: IGodotScene<IGodotRest, never> = await godot([
    "rest",
    String(weight),
  ]);
  const shape: IGodotRest = runtime.meshes[0]!;
  assert.equal(shape.weight, 0);
  assert.equal(outermost(shape.vertices), 1);
  assert.equal(outermost(shape.restored), 1.375);
  console.log({ format, importedWeight: shape.weight, restoredWeight: weight });
}

interface IDefaultShape {
  weight: number;
  vertices: number[][];
}

interface IBlenderRest {
  meshes: IDefaultShape[];
  actionRanges: number[][];
}

interface IGodotRest extends IDefaultShape {
  restored: number[][];
}

function outermost(vertices: readonly number[][]): number {
  return Math.max(...vertices.map(([x]: number[]): number => x!));
}
