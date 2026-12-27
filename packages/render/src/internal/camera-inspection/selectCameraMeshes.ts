import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { Box3, Mesh } from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { IDrawnMaterialRange } from "./IDrawnMaterialRange";
import type { ISelectedCameraMeshes } from "./ISelectedCameraMeshes";
import { readCameraMeshBox } from "./readCameraMeshBox";
import { readDrawnRanges } from "./readDrawnRanges";

/**
 * Select the meshes whose world box concerns a camera measurement.
 *
 * @param reaches Whether a world box can hold what is measured.
 * @returns Undefined when their triangles go beyond the budget.
 */
export function selectCameraMeshes(
  meshes: readonly Mesh[],
  triangleBudget: number,
  reaches: (world: Box3) => boolean,
): ISelectedCameraMeshes | undefined {
  const selected: ISelectedCameraMeshes.IMesh[] = [];
  let triangles: number = 0;
  for (const mesh of meshes) {
    const world: Box3 | undefined = readCameraMeshBox(mesh);
    if (world === undefined || !reaches(world)) continue;
    const ranges: readonly IDrawnMaterialRange[] = readDrawnRanges(mesh);
    for (const range of ranges)
      triangles += Math.floor((range.end - range.start) / 3);
    if (triangles > triangleBudget) return undefined;

    // The owned skin's GPU result may differ by its rounding bound, in mesh units.
    const e: readonly number[] = mesh.matrixWorld.elements;
    const slack: number = isAutoMovieSkinnedMesh(mesh)
      ? mesh.tolerance() *
        Math.max(
          AutoMovieGeometryMath.hypot(e[0]!, e[4]!, e[8]!),
          AutoMovieGeometryMath.hypot(e[1]!, e[5]!, e[9]!),
          AutoMovieGeometryMath.hypot(e[2]!, e[6]!, e[10]!),
        )
      : 0;
    selected.push({ mesh, ranges, slack });
  }
  return { selected, triangles };
}
