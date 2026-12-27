import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { IProbeSurface } from "./IProbeSurface";

/**
 * Near and far plane of a light probe's cube faces, in metres.
 *
 * The far plane is the distance to the farthest corner of any surface's bounds.
 * The near plane is the distance to the nearest surface divided by `sqrt(3)`,
 * as the corner of a face with a right angle of view sees a point at that share
 * of its distance in depth. A surface whose bounds hold the probe, such as the
 * room around it, is measured by its triangles, and by the range limit when it
 * has none. Both planes scale with the scene.
 */
export function measureProbeRange(
  surfaces: readonly IProbeSurface[],
  position: THREE.Vector3,
): { readonly near: number; readonly far: number } {
  let far: number = 0;
  let nearest: number = Infinity;
  for (const { box, triangles } of surfaces) {
    far = Math.max(
      far,
      AutoMovieGeometryMath.hypot(
        Math.max(position.x - box.min.x, box.max.x - position.x),
        Math.max(position.y - box.min.y, box.max.y - position.y),
        Math.max(position.z - box.min.z, box.max.z - position.z),
      ),
    );
    const outside: number = box.distanceToPoint(position);
    if (outside >= nearest) continue;
    if (outside > 0) nearest = outside;
    else
      nearest = Math.min(
        nearest,
        measureTriangles(
          triangles(),
          position,
          (far / LARGEST_RANGE) * Math.sqrt(3),
        ),
      );
  }
  // An empty scene draws nothing at any range.
  if (far === 0) far = 1;
  return {
    near: Math.min(
      far / 2,
      Math.max(far / LARGEST_RANGE, nearest / Math.sqrt(3)),
    ),
    far,
  };
}

/**
 * Distance from a point to the nearest of some triangles, or to the first one that
 * is no farther than `enough`.
 */
function measureTriangles(
  corners: Float64Array | null,
  position: THREE.Vector3,
  enough: number,
): number {
  if (corners === null) return 0;
  const triangle: THREE.Triangle = new THREE.Triangle();
  const closest: THREE.Vector3 = new THREE.Vector3();
  let nearest: number = Infinity;
  for (let at: number = 0; at < corners.length; at += 9) {
    triangle.a.fromArray(corners, at);
    triangle.b.fromArray(corners, at + 3);
    triangle.c.fromArray(corners, at + 6);
    triangle.closestPointToPoint(position, closest);
    nearest = Math.min(nearest, closest.distanceToSquared(position));
    if (nearest <= enough * enough) break;
  }
  return Math.sqrt(nearest);
}

/**
 * Largest ratio of the far plane to the near one. A 24-bit depth buffer steps
 * by `z^2 / (near 2^24)` at depth `z`, so at this ratio two surfaces are told
 * apart when they differ by 1/256 of their distance or more.
 */
const LARGEST_RANGE: number = 65536;
