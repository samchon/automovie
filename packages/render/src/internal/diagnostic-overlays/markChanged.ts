import * as THREE from "three";

import { isInterleavedBufferAttribute } from "../three-kinds/isInterleavedBufferAttribute";

/**
 * Tell three.js that a geometry's positions were rewritten in place, and bound
 * the new positions: the geometry measured its bounds when it was made, before
 * the first write, so they would otherwise stay those of the zero buffer.
 */
export function markChanged(geometry: THREE.BufferGeometry): void {
  const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute(
      geometry.hasAttribute("instanceStart") ? "instanceStart" : "position",
    );
  if (isInterleavedBufferAttribute(attribute))
    attribute.data.needsUpdate = true;
  else attribute.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}
