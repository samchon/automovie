import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type * as THREE from "three";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";

/**
 * Hash the drawn Float32 rest corners in index order. Merging another part
 * before this one changes its vertex indices but not its local coordinates.
 * This proves the triangulated positions only, not the material or its inputs.
 */
export function digestRigidCorners(surface: IInspectionSurface): string {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    surface.object.geometry.getAttribute("position");
  const corners: Float32Array = new Float32Array(surface.vertices.length * 3);
  let offset: number = 0;
  for (const vertex of surface.vertices) {
    corners[offset++] = position.getX(vertex);
    corners[offset++] = position.getY(vertex);
    corners[offset++] = position.getZ(vertex);
  }
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    new Uint8Array(corners.buffer),
  );
}
