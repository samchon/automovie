import type * as THREE from "three";

import { readFramebufferStorage } from "./readFramebufferStorage";

/**
 * Read whether the bound colour attachment converts to sRGB when it is written.
 * It refuses the attachments that {@link readFramebufferStorage} does.
 */
export function readFramebufferDestinationEncoding(
  renderer: Pick<THREE.WebGLRenderer, "getContext">,
): "linear" | "srgb" {
  return readFramebufferStorage(renderer).encoding;
}
