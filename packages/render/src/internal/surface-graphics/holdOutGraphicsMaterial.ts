import * as THREE from "three";

/**
 * The holdout of one material: for a blended material below full opacity, a
 * depth-free material that multiplies the colour and alpha beneath it by one
 * minus that opacity; for any other, a depth-only material.
 */
export function holdOutGraphicsMaterial(
  original: THREE.Material,
): THREE.MeshBasicMaterial {
  return original.transparent &&
    original.blending === THREE.NormalBlending &&
    original.opacity < 1
    ? new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: original.opacity,
        depthWrite: false,
        side: original.side,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      })
    : new THREE.MeshBasicMaterial({ colorWrite: false });
}
