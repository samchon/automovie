import * as THREE from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";

/**
 * Determine whether an object's local or world transform might vary over time
 * because the object or any ancestor is dynamic, skeletal, morph-driven,
 * placed by a bound vertex deformation, camera-driven, or explicitly marked
 * time-varying.
 *
 * Adapted from `UsdGeomXformCache::TransformMightBeTimeVarying`
 * (`PixarAnimationStudios/OpenUSD@ab07024aee`
 * `pxr/usd/usdGeom/xformCache.h:103-105`, Modified Apache-2.0 — algorithm)
 * and Bevy's static/dynamic transform propagation split
 * (`bevyengine/bevy@a4caf9f0a0` `crates/bevy_transform/src/systems.rs:201`,
 * MIT/Apache-2.0).
 */
export function transformMightBeTimeVarying(
  object: THREE.Object3D,
  dynamicRoots?: ReadonlySet<THREE.Object3D>,
): boolean {
  for (
    let current: THREE.Object3D | null = object;
    current !== null;
    current = current.parent
  ) {
    if (isNodeTimeVarying(current, dynamicRoots)) return true;
  }
  return false;
}

function isNodeTimeVarying(
  node: THREE.Object3D,
  dynamicRoots?: ReadonlySet<THREE.Object3D>,
): boolean {
  if (dynamicRoots !== undefined && dynamicRoots.has(node)) return true;
  if (node instanceof THREE.Bone) return true;
  if (node instanceof THREE.Camera) return true;
  if (isAutoMovieSkinnedMesh(node)) return true;
  if (
    node instanceof THREE.Mesh &&
    node.morphTargetInfluences !== undefined &&
    node.morphTargetInfluences.length > 0
  )
    return true;
  const data: Record<string, unknown> = node.userData;
  if (
    data.automovieTransformTimeVarying === true ||
    data.automovieMorphTargetDrivers !== undefined ||
    readVertexDeformations(node).length !== 0
  )
    return true;
  return false;
}
