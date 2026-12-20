import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";
import type * as THREE from "three";

import { isFloat32Array } from "../three-kinds/isFloat32Array";

/** Check that physical references describe the actual resident XYZ vertices. */
export function validateGeometryPhysicalVertices(
  geometry: THREE.BufferGeometry,
  result: NonNullable<IAutoMovieMesh["physicalVertices"]>,
): void {
  const position: ReturnType<THREE.BufferGeometry["getAttribute"]> =
    geometry.getAttribute("position");
  if (
    position === undefined ||
    position.itemSize !== 3 ||
    position.normalized ||
    !isFloat32Array(position.array)
  )
    throw new Error(
      "Physical source correspondence needs resident Float32 XYZ.",
    );
  const positions: number[] = [];
  for (let vertex: number = 0; vertex < position.count; ++vertex)
    positions.push(
      position.getX(vertex),
      position.getY(vertex),
      position.getZ(vertex),
    );
  AutoMovieGeometryMath.resolveMeshPhysicalVertices({
    positions,
    physicalVertices: result,
  });
}
