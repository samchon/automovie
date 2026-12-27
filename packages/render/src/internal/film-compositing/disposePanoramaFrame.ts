import type * as THREE from "three";

import type { IPanoramaFrame } from "./IPanoramaFrame";
import { PANORAMA_FRAMES } from "./PANORAMA_FRAMES";

/** Release what a renderer keeps to draw panoramas; a later draw makes it again. */
export function disposePanoramaFrame(
  renderer: Pick<THREE.WebGLRenderer, "render">,
): void {
  const kept: IPanoramaFrame | undefined = PANORAMA_FRAMES.get(renderer);
  if (kept === undefined) return;
  PANORAMA_FRAMES.delete(renderer);
  kept.face?.target.dispose();
  kept.full.quad.geometry.dispose();
  kept.full.quad.material.dispose();
}
