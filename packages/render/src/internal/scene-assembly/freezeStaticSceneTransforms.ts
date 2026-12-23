import * as THREE from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";

/**
 * Bake `matrix` and `matrixWorld` once and disable per-frame local TRS
 * recomposition (`matrixAutoUpdate = false`) on every provably static subtree
 * under `root` in a single top-down pass, keeping all time-varying nodes and
 * their descendants live (`matrixAutoUpdate = true`).
 *
 * Adapted from `UsdGeomXformCache::TransformMightBeTimeVarying`
 * (`PixarAnimationStudios/OpenUSD@ab07024aee`
 * `pxr/usd/usdGeom/xformCache.h:103-105`, Modified Apache-2.0 — algorithm)
 * and Bevy's static/dynamic transform propagation split
 * (`bevyengine/bevy@a4caf9f0a0` `crates/bevy_transform/src/systems.rs:201`,
 * MIT/Apache-2.0).
 */
export function freezeStaticSceneTransforms(
  root: THREE.Object3D,
  dynamicRoots?: ReadonlySet<THREE.Object3D>,
): { readonly frozenCount: number; readonly dynamicCount: number } {
  root.updateMatrixWorld(true);
  let frozenCount: number = 0;
  let dynamicCount: number = 0;

  function visit(node: THREE.Object3D, ancestorDynamic: boolean): void {
    const nodeDynamic: boolean =
      ancestorDynamic || isNodeOwnTimeVarying(node, dynamicRoots);
    if (node !== root) {
      if (nodeDynamic) {
        node.matrixAutoUpdate = true;
        ++dynamicCount;
      } else {
        node.updateMatrix();
        node.matrixAutoUpdate = false;
        ++frozenCount;
      }
    }
    for (let i: number = 0; i < node.children.length; ++i)
      visit(node.children[i]!, nodeDynamic);
  }

  visit(root, false);
  return { frozenCount, dynamicCount };
}

function isNodeOwnTimeVarying(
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
  return (
    data.automovieTransformTimeVarying === true ||
    data.automovieMorphTargetDrivers !== undefined ||
    readVertexDeformations(node).length !== 0
  );
}
