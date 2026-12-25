import type { IAutoMovieExportFile } from "@automovie/interface";
import assert from "node:assert/strict";

import { readGltfJson } from "./readGltfJson";

/** Read the default weight of the edited shape, whose one moved vertex is stored alone. */
export function readExpressionWeight(
  files: readonly IAutoMovieExportFile[],
): number {
  const json: IExpressionAsset = readGltfJson(files[0]!.bytes);
  const position: number = json.meshes[0]!.primitives[0]!.targets[0]!.POSITION;
  assert.equal(json.accessors[position]!.sparse?.count, 1);
  const defaults: number[] | undefined = json.nodes.find(
    ({ mesh }): boolean => mesh === 0,
  )?.weights;
  assert.deepEqual(defaults, [0.75]);
  return defaults[0]!;
}

interface IExpressionAsset {
  nodes: { mesh?: number; weights?: number[] }[];
  meshes: { primitives: { targets: { POSITION: number }[] }[] }[];
  accessors: { sparse?: { count: number } }[];
}
