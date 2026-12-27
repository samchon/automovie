import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import * as THREE from "three";

import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import type { ITrackRay } from "./ITrackRay";

/**
 * The part of a camera ray before a point in which a surface hides it, or null
 * when no length of it is left.
 *
 * @param cover Metres in front of the point that may hold surfaces of its own.
 *   A surface nearer than single precision separates is always its own.
 */
export function aimTrackRay(
  index: number,
  ray: IInspectionFrameRay,
  at: THREE.Vector3,
  cover: number = 0,
): ITrackRay | null {
  const distance: number = new THREE.Vector3(...ray.origin)
    .sub(at)
    .negate()
    .dot(new THREE.Vector3(...ray.direction));
  const travel: number =
    distance - Math.max(cover, SINGLE_PRECISION * Math.max(1, distance));
  if (travel <= 0) return null;
  const entry: ReturnType<
    typeof AutoMovieGeometryMeshRayQueryOperations.prepareBoxRay
  >["entry"] = AutoMovieGeometryMeshRayQueryOperations.prepareBoxRay(
    ray.origin,
    ray.direction,
    travel,
  ).entry;
  return {
    index,
    ray,
    travel,
    meets: (low: readonly number[], high: readonly number[]): boolean =>
      entry(low, high) !== null,
  };
}

/** The spacing of single-precision coordinates relative to their size. */
const SINGLE_PRECISION: number = (1 / 8388608);
