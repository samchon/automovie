import * as THREE from "three";

import { readAttributeFloats } from "./readAttributeFloats";

/**
 * Give an owned clone Float32 vectors before its world matrix is baked in.
 *
 * A quantized (normalized integer) position holds only [-1, 1] or [0, 1]; its
 * node matrix dequantizes it. Baking that matrix into the integer storage
 * would clamp or wrap the vertices, and a half-float attribute stores raw
 * binary16 words. Each transformed vector attribute that is not already plain
 * Float32 is therefore decoded into a new Float32 attribute. Plain Float32
 * attributes, interleaved or not, are kept as they are.
 *
 * @param geometry The owned clone to prepare.
 */
export function floatTransformedAttributes(
  geometry: THREE.BufferGeometry,
): void {
  for (const name of ["position", "normal", "tangent"] as const) {
    const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      geometry.getAttribute(name);
    if (
      attribute === undefined ||
      (!attribute.normalized && attribute.array instanceof Float32Array)
    )
      continue;
    geometry.setAttribute(
      name,
      new THREE.BufferAttribute(
        readAttributeFloats(attribute),
        attribute.itemSize,
      ),
    );
  }
}
