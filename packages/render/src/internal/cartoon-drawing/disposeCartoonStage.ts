import type * as THREE from "three";

import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { CARTOON_STAGES } from "./CARTOON_STAGES";
import type { ICartoonStage } from "./ICartoonStage";

/** Release what a renderer keeps to draw lines; a later draw makes it again. */
export function disposeCartoonStage(renderer: THREE.WebGLRenderer): void {
  const stage: ICartoonStage | undefined = CARTOON_STAGES.get(renderer);
  if (stage === undefined) return;
  CARTOON_STAGES.delete(renderer);
  restoreRenderModeState([
    (): void => stage.bodies.dispose(),
    (): void => stage.ink?.dispose(),
    (): void => stage.hidden.dispose(),
    ...stage.marks.map((target) => (): void => target.dispose()),
    ...stage.materials.map((material) => (): void => material.dispose()),
    (): void => stage.quad.geometry.dispose(),
  ]);
}
