import * as THREE from "three";

import type { IDrawFault } from "../draw-faults/IDrawFault";
import { setDrawFault } from "../draw-faults/setDrawFault";

/** One white texel in place of an image that could not be read, with the fault that its clones carry on. */
export function createMissingTexture(fault: IDrawFault): THREE.Texture {
  const texture: THREE.DataTexture = new THREE.DataTexture(
    new Uint8Array(4).fill(255),
    1,
    1,
  );
  setDrawFault(texture, fault);
  texture.needsUpdate = true;
  return texture;
}
