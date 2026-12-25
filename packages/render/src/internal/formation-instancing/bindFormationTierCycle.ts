import type * as THREE from "three";

import type { AutoMovieRenderFormationClip } from "../../scene/formation/AutoMovieRenderFormationClip";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { bindFormationClip } from "./bindFormationClip";
import { selectFormationShadowPalette } from "./selectFormationShadowPalette";

/**
 * Bind one resident tier's cycle to its mesh and supported shadow projections.
 * Every pass finds the same cycle in the mesh's bound deformations; shadow
 * dispatch consumes the tier-owned pair. Static tiers keep Three's defaults.
 * Original palette identities remain authoritative during temporary guide
 * overrides, so no pass creates new shadow-program identities for this mesh.
 */
export function bindFormationTierCycle(
  mesh: THREE.InstancedMesh,
  representation: IFormationTierRepresentation,
): void {
  if (representation.cycle !== null)
    bindFormationClip(mesh, representation.cycle);
  const shadows: AutoMovieRenderFormationClip.IShadowMaterials | null =
    representation.shadows;
  if (shadows === null) return;
  mesh.customDepthMaterial = shadows.depth;
  mesh.customDistanceMaterial = shadows.distance;
  mesh.onBeforeShadow = (
    _renderer: THREE.WebGLRenderer,
    _object: THREE.Scene<THREE.Object3DEventMap>,
    _camera: THREE.Camera,
    _shadowCamera: THREE.Camera,
    geometry: THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    >,
    material: THREE.Material<THREE.MaterialEventMap>,
    group: THREE.Group | THREE.GeometryGroup | null,
  ): void => {
    shadows.beforeDraw(
      material,
      selectFormationShadowPalette(geometry, representation.materials, group),
    );
  };
}
