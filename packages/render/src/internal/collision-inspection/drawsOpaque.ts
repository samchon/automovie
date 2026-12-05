import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

/**
 * Whether a material draws opaque: neither blended nor transmissive.
 */
export function drawsOpaque(material: THREE.Material): boolean {
  return (
    !material.transparent &&
    !(
      AutoMovieRenderThreeKind.isMeshPhysicalMaterial(material) &&
      material.transmission > 0
    )
  );
}
