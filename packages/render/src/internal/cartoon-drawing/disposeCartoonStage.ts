import type * as THREE from "three";

import { CARTOON_STAGES } from "./CARTOON_STAGES";
import type { ICartoonStage } from "./ICartoonStage";

/** Release what a renderer keeps to draw lines; a later draw makes it again. */
export function disposeCartoonStage(renderer: THREE.WebGLRenderer): void {
  const stage: ICartoonStage | undefined = CARTOON_STAGES.get(renderer);
  if (stage === undefined) return;
  CARTOON_STAGES.delete(renderer);
  stage.bodies.dispose();
  stage.ink?.dispose();
  stage.hidden.dispose();
  for (const target of stage.marks) target.dispose();
  for (const material of stage.materials) material.dispose();
  stage.quad.geometry.dispose();
}
