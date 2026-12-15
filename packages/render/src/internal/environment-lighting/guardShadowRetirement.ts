import * as THREE from "three";

import type { IAutoMovieRenderShadowRetirement } from "../../scene/lighting/IAutoMovieRenderShadowRetirement";
import type { IAutoMovieRenderShadowRetirementHost } from "../../scene/lighting/IAutoMovieRenderShadowRetirementHost";
import type { IGuardSceneShadowRetirementAttempt } from "./IGuardSceneShadowRetirementAttempt";

/** Guard retirement and later reads while shadow resources are uncertain. */
export function guardShadowRetirement(
  scene: THREE.Scene | undefined,
  renderer: IAutoMovieRenderShadowRetirementHost,
  attempt?: IGuardSceneShadowRetirementAttempt,
): void {
  const previous: IAutoMovieRenderShadowRetirement | undefined =
    renderer.autoMovieShadowRetirement;
  if (previous !== undefined) throw previous.error;
  if (attempt === undefined) return;
  const current: IAutoMovieRenderShadowRetirement = {
    scene,
    resources: [...attempt.resources],
    nativeDepth: [...attempt.nativeDepth],
    error: new Error("The scene's shadow resources are still being retired."),
  };
  renderer.autoMovieShadowRetirement = current;
  try {
    attempt.run();
    delete renderer.autoMovieShadowRetirement;
  } catch (error) {
    current.error = error;
    throw error;
  }
}
