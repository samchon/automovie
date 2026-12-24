import type { IAutoMovieMesh, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";

import type { readPolygonFigure } from "./readPolygonFigure";

/** Join rigid parts into one skin, each part bound whole to the bone that carries it. */
export function exportPolygonMesh(
  skeleton: IAutoMovieSkeleton,
  parts: readonly readPolygonFigure.IPart[],
): IAutoMovieMesh {
  const joints: string[] = skeleton.bones.map(({ bone }): string => bone);
  const indices: number[] = [];
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (const part of parts) {
    const joint: number = joints.indexOf(part.carrier);
    assert.ok(joint >= 0, part.id);
    const offset: number = positions.length / 3;
    for (const value of part.positions) positions.push(value);
    for (let vertex: number = 0; vertex < part.positions.length / 3; ++vertex) {
      boneIndices.push(joint, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    for (const index of part.indices) indices.push(offset + index);
  }
  return {
    positions,
    indices,
    normals: null,
    uvs: null,
    skin: { joints, boneIndices, weights },
  };
}
