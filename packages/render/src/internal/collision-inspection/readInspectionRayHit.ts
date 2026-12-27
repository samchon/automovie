import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieInspectionRayHit,
} from "@automovie/interface";
import * as THREE from "three";

import type { IInspectionRayMaterial } from "./IInspectionRayMaterial";
import type { IInspectionRaySurface } from "./IInspectionRaySurface";

/** Interpolate from the admitted corners, preserving the world winding. */
export function readInspectionRayHit(
  surface: IInspectionRaySurface,
  hit: IAutoMovieDetailedMeshRayHit,
): IAutoMovieInspectionRayHit {
  const start: number = 3 * hit.triangle;
  const a: THREE.Vector3 = new THREE.Vector3().fromArray(
    surface.positions,
    3 * start,
  );
  const b: THREE.Vector3 = new THREE.Vector3().fromArray(
    surface.positions,
    3 * start + 3,
  );
  const c: THREE.Vector3 = new THREE.Vector3().fromArray(
    surface.positions,
    3 * start + 6,
  );
  const normal: THREE.Vector3 = new THREE.Vector3().subVectors(b, a)
    .cross(new THREE.Vector3().subVectors(c, a));
  // A representable cross product can overflow to Infinity under hypot.
  const length: number = AutoMovieGeometryMath.hypot(
    normal.x,
    normal.y,
    normal.z,
  );
  const validLength: boolean = length > 0 && length < Infinity;
  if (!validLength)
    throw new Error("The hit triangle has no representable world normal.");
  normal.divideScalar(length);
  const [u, v, w] = hit.barycentric;
  const point: THREE.Vector3 = a.multiplyScalar(u).addScaledVector(b, v).addScaledVector(
    c,
    w,
  );
  const material: IInspectionRayMaterial = surface.materials[hit.triangle]!;
  return {
    ...hit,
    path: surface.path,
    node: surface.node,
    vertices: [
      surface.vertices[start]!,
      surface.vertices[start + 1]!,
      surface.vertices[start + 2]!,
    ],
    point: { x: point.x, y: point.y, z: point.z },
    normal: { x: normal.x, y: normal.y, z: normal.z },
    material: material.name,
    materialType: material.type,
    opaque: material.opaque,
  };
}
