import type { IAutoMovieSectionPlane } from "@automovie/interface";
import * as THREE from "three";

import type { ISectionFrame } from "./ISectionFrame";

/**
 * Lay coordinates in a plane of any direction. The first runs across the normal
 * and the world axis farthest from it, so that the two never come near one line.
 */
export function frameSection(
  { point, normal }: IAutoMovieSectionPlane,
): ISectionFrame {
  const n: THREE.Vector3 = new THREE.Vector3(normal.x, normal.y, normal.z).normalize();
  const size: THREE.Vector3 = new THREE.Vector3(
    Math.abs(n.x),
    Math.abs(n.y),
    Math.abs(n.z),
  );
  const least: number = Math.min(size.x, size.y, size.z);
  const axis: THREE.Vector3 = new THREE.Vector3();
  if (size.x === least) axis.x = 1;
  else if (size.y === least) axis.y = 1;
  else axis.z = 1;
  const across: THREE.Vector3 = new THREE.Vector3().crossVectors(n, axis).normalize();
  const along: THREE.Vector3 = new THREE.Vector3().crossVectors(n, across);
  return {
    origin: [point.x, point.y, point.z],
    normal: n.toArray(),
    across: across.toArray(),
    along: along.toArray(),
  };
}
