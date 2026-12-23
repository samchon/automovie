import type * as THREE from "three";

import type { ISubsurfaceStage } from "./ISubsurfaceStage";
import { SUBSURFACE_STAGES } from "./SUBSURFACE_STAGES";

/** Release what a renderer keeps to spread light; a later draw makes it again. */
export function disposeSubsurfaceStage(renderer: THREE.WebGLRenderer): void {
  const stage: ISubsurfaceStage | undefined = SUBSURFACE_STAGES.get(renderer);
  if (stage === undefined) return;
  SUBSURFACE_STAGES.delete(renderer);
  stage.light.dispose();
  stage.spread.dispose();
  stage.material.dispose();
  stage.quad.geometry.dispose();
}
