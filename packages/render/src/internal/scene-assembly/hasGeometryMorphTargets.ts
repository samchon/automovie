import type * as THREE from "three";

import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Whether a geometry carries morph targets, either through Three's native
 * `morphAttributes` or through AutoMovie's compact sparse GPU morph layout.
 */
export function hasGeometryMorphTargets(
  geometry: THREE.BufferGeometry,
): boolean {
  return (
    Boolean(geometry.morphAttributes.position?.length) ||
    readSparseMorphLayout(geometry) !== undefined
  );
}
