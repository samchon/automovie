import type * as THREE from "three";

import type { IGuardRenderModeRetirementAttempt } from "./IGuardRenderModeRetirementAttempt";
import type { IRetirement } from "./IRetirement";
import { RETIRING } from "./RETIRING";
import { restoreRenderModeState } from "./restoreRenderModeState";

/** Guard new mode work while a scene mode restoration is active or failed. */
export function guardRenderModeRetirement(
  scene: THREE.Scene,
  attempt?: IGuardRenderModeRetirementAttempt,
): void {
  const previous: IRetirement | undefined = scene.userData[RETIRING];
  if (previous !== undefined) {
    if (attempt === undefined || !previous.active) throw previous.error;
    // An outer Edge owner must still retire its already-owned fill; the parent callback retains that handle and collects the nested cause.
    if (attempt.primary === undefined) attempt.run();
    else restoreRenderModeState([attempt.run], attempt.primary);
    return;
  }
  if (attempt === undefined) return;
  const current: IRetirement = {
    run: attempt.run,
    active: true,
    error: new Error("The scene's pass resources are still being restored."),
  };
  scene.userData[RETIRING] = current;
  try {
    current.run();
  } catch (error) {
    current.active = false;
    if (attempt.primary === undefined) current.error = error;
    else {
      try {
        restoreRenderModeState(
          [
            (): never => {
              throw error;
            },
          ],
          attempt.primary,
        );
      } catch (failure) {
        current.error = failure;
      }
    }
    throw current.error;
  }
  delete scene.userData[RETIRING];
  if (attempt.primary !== undefined) throw attempt.primary.error;
}
