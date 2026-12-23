import type { IAutoMovieDrawnSurfacePoint } from "@automovie/interface";
import type * as THREE from "three";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { ISurfaceOwner } from "./ISurfaceOwner";
import { meanTrianglePoint } from "./meanTrianglePoint";
import { readPointTriangle } from "./readPointTriangle";

/** The world position of a surface point, or null when the frame draws none. */
export function placeSurfacePoint(
  scene: THREE.Scene,
  owner: ISurfaceOwner | null | undefined,
  point: IAutoMovieDrawnSurfacePoint,
): THREE.Vector3 | null {
  const triangle: IInspectionSurface | null = readPointTriangle(
    scene,
    owner,
    point,
  );
  return triangle === null
    ? null
    : meanTrianglePoint(triangle.positions, point.barycentric);
}
