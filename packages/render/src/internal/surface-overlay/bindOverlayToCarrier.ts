import * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import { fixShadowRole } from "../environment-lighting/fixShadowRole";
import { readBoundFormationClip } from "../formation-instancing/readBoundFormationClip";
import { readFormationClipDeformation } from "../formation-instancing/readFormationClipDeformation";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { SKIN_REST_DEFORMATION } from "../skeletal-pose/SKIN_REST_DEFORMATION";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { castVertexDeformations } from "../vertex-deformation/castVertexDeformations";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { WIND_BEND_DEFORMATIONS } from "../wind-bend/WIND_BEND_DEFORMATIONS";
import type { IBindOverlayOptions } from "./IBindOverlayOptions";

/**
 * Create an overlay mesh that draws in `carrier`'s local space by the same
 * skeleton, instances and transferable GPU vertex program as `carrier`.
 *
 * The overlay's `matrixWorld` tracks `carrier.matrixWorld` on every world
 * update, so the overlay can live under any parent group (such as a graphic
 * key group or a body's root) while remaining locked to the carrier's exact
 * placement, skinning bind matrices and instance transforms.
 */
export function bindOverlayToCarrier<TMaterial extends THREE.Material>(
  carrier: THREE.Mesh,
  geometry: THREE.BufferGeometry,
  material: TMaterial,
  options: IBindOverlayOptions,
  own: (resource: IOwnedResource) => void,
): THREE.Mesh<THREE.BufferGeometry, TMaterial> {
  const deformations: readonly IVertexDeformation[] =
    selectTransferableDeformations(carrier, geometry);
  installVertexDeformations(material, deformations);

  let mesh: THREE.Mesh<THREE.BufferGeometry, TMaterial>;
  let syncInstance: (() => void) | null = null;
  if (isInstancedMesh(carrier)) {
    const instanced: THREE.InstancedMesh<THREE.BufferGeometry, TMaterial> =
      new THREE.InstancedMesh(geometry, material, carrier.instanceMatrix.count);
    own(instanced);
    let matrixVersion: number = -1;
    syncInstance = (): void => {
      instanced.count = carrier.count;
      instanced.frustumCulled = carrier.frustumCulled;
      instanced.boundingSphere = carrier.boundingSphere;
      instanced.visible = carrier.visible;
      if (carrier.instanceMatrix.version !== matrixVersion) {
        (instanced.instanceMatrix.array as Float32Array).set(
          carrier.instanceMatrix.array as Float32Array,
        );
        instanced.instanceMatrix.needsUpdate = true;
        matrixVersion = carrier.instanceMatrix.version;
      }
    };
    syncInstance();
    mesh = instanced;
  } else if (isSkinnedMesh(carrier)) {
    const skinned: THREE.SkinnedMesh<THREE.BufferGeometry, TMaterial> =
      isAutoMovieSkinnedMesh(carrier)
        ? new PosedSkinnedMesh(geometry, material, carrier.method)
        : new THREE.SkinnedMesh(geometry, material);
    skinned.bindMode = carrier.bindMode;
    skinned.bind(carrier.skeleton, carrier.bindMatrix);
    mesh = skinned;
  } else {
    mesh = new THREE.Mesh(geometry, material);
  }

  if (options.fixShadow === true)
    fixShadowRole(mesh, {
      cast: options.castShadow,
      receive: options.receiveShadow,
    });
  else {
    mesh.castShadow = options.castShadow;
    mesh.receiveShadow = options.receiveShadow;
  }
  bindVertexDeformations(mesh, deformations);
  if (options.castShadow && deformations.length > 0)
    castVertexDeformations(mesh, own);

  mesh.matrixAutoUpdate = false;
  function syncWorld(): void {
    carrier.updateWorldMatrix(true, false);
    mesh.matrixWorld.copy(carrier.matrixWorld);
    mesh.matrixWorldNeedsUpdate = false;
    syncInstance?.();
  }
  mesh.updateMatrixWorld = (): void => {
    syncWorld();
    for (const child of mesh.children) child.updateMatrixWorld(true);
  };
  mesh.updateWorldMatrix = (
    updateParents?: boolean,
    updateChildren?: boolean,
  ): void => {
    if (updateParents && mesh.parent !== null)
      mesh.parent.updateWorldMatrix(true, false);
    syncWorld();
    if (updateChildren)
      for (const child of mesh.children) child.updateWorldMatrix(false, true);
  };
  syncWorld();
  return mesh;
}

/**
 * Keep the carrier deformations that apply to an overlay geometry's own
 * transferred attributes, leaving out carrier-indexed slope and morph tables.
 */
function selectTransferableDeformations(
  carrier: THREE.Mesh,
  geometry: THREE.BufferGeometry,
): readonly IVertexDeformation[] {
  const bound: readonly IVertexDeformation[] = readVertexDeformations(carrier);
  if (bound.length === 0) return [];
  const skinned: boolean = isSkinnedMesh(carrier);
  const hasSkinRest: boolean = readSkinRest(geometry) !== undefined;
  const clip: IAutoMovieRenderFormationClip | null =
    readBoundFormationClip(carrier);
  const clipDeformation: IVertexDeformation | null =
    clip !== null && geometry.hasAttribute("automovieRows")
      ? readFormationClipDeformation(clip)
      : null;
  const hasWind: boolean =
    geometry.hasAttribute("automovieBendBase") &&
    geometry.hasAttribute("automovieBendTip");
  return bound.filter((deformation): boolean => {
    if (skinned && deformation === DUAL_QUATERNION_DEFORMATION) return true;
    if (skinned && hasSkinRest && deformation === SKIN_REST_DEFORMATION)
      return true;
    if (clipDeformation !== null && deformation === clipDeformation)
      return true;
    if (hasWind && WIND_BEND_DEFORMATIONS.has(deformation)) return true;
    return false;
  });
}
