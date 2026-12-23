import type { IAutoMovieInspectionPass } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { guardRenderModeRetirement } from "../render-modes/guardRenderModeRetirement";

/**
 * Bring a scene to the state a pass draws. A scene whose last restoration is
 * active or failed refuses every pass before anything changes.
 */
export function applyRenderPass(
  scene: THREE.Scene,
  pass: IAutoMovieRenderPass,
  values: IAutoMovieInspectionPass.IValues,
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  return pass.apply(scene, values);
}
