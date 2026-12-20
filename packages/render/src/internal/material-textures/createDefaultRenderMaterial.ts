import { AutoMovieGeometryRenderMaterial } from "@automovie/geometry";
import * as THREE from "three";

/**
 * Neutral linear-gray rough dielectric used for a part without a material.
 * Caller owns this new material; no decoded texture or shader table is
 * acquired.
 */
export function createDefaultRenderMaterial(): THREE.MeshStandardMaterial {
  const { baseColor, metallic, roughness } = AutoMovieGeometryRenderMaterial.defaultMaterial();
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(baseColor.r, baseColor.g, baseColor.b),
    metalness: metallic,
    roughness,
  });
}
