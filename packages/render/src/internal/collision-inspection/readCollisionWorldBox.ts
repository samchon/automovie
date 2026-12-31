import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import { isAffineMatrix } from "./isAffineMatrix";

/**
 * Enclose a placed local box by its eight transformed corners.
 *
 * An affine placement adds the translation last, as `Vector3.applyMatrix4` does for the
 * vertices of a surface. Rounding keeps order, so the box holds every vertex that the
 * same matrix places. A projective placement projects the eight corners.
 *
 * @param local A box in the matrix's source space. An empty one stays empty.
 * @param matrix The placement.
 * @returns The world box.
 */
export function readCollisionWorldBox(
  local: THREE.Box3,
  matrix: THREE.Matrix4,
): IAutoMovieSubjectBox {
  if (local.isEmpty())
    return {
      min: { x: Infinity, y: Infinity, z: Infinity },
      max: { x: -Infinity, y: -Infinity, z: -Infinity },
    };
  if (isAffineMatrix(matrix))
    return AutoMovieGeometryMath.prepareTransformedBoxBounds({
      min: local.min,
      max: local.max,
    })(matrix.elements);
  const box: THREE.Box3 = local.clone().applyMatrix4(matrix);
  return {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
}
