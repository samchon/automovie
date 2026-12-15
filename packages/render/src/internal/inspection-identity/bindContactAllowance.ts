import type { Object3D } from "three";

import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksSupportPhase } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksSupportPhase";
import { bindContactAllowances } from "./bindContactAllowances";

/** Bind shallow contact to the role's exact drawn parts and active film range. */
export function bindContactAllowance(
  scene: Object3D,
  window: Pick<IAutoMovieRenderSelectPlacedChecksSupportPhase, "from" | "to" | "contactParts">,
  bound: readonly [Object3D, Object3D],
): IAutoMovieRenderObservePlacedSceneCheck.IContactAllowance | undefined {
  return bindContactAllowances(scene, window, bound)[0];
}
