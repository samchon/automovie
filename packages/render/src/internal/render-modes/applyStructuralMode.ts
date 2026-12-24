import type * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { hideSurfaceGraphic } from "../surface-graphics/hideSurfaceGraphic";
import type { IHiddenSceneHelpers } from "./IHiddenSceneHelpers";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { hideSceneHelpers } from "./hideSceneHelpers";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";
import { suspendEnvironment } from "./suspendEnvironment";
import { suspendFog } from "./suspendFog";

/**
 * Build a pass on a scene without what a guide picture leaves out: the marked
 * helpers, the fog and image lighting, and the graphics on surfaces, beneath
 * which the prop's own surface already draws. `kept` names what the pass draws
 * all the same.
 *
 * The pass is built last, so its own overlay stays visible. The handle's
 * restore puts back what this boundary suspended after the pass's own state,
 * each step attempted even when another fails, and `omitted` names the point
 * clouds, lines and sprites no pass material can draw.
 */
export function applyStructuralMode(
  scene: THREE.Scene,
  build: () => IAutoMovieRenderModeHandle,
  kept: IKeptScene = {},
): IAutoMovieRenderModeHandle {
  const helpers: IHiddenSceneHelpers = hideSceneHelpers(scene);
  const restoreFog: () => void =
    kept.atmosphere === true ? (): void => {} : suspendFog(scene);
  const restoreEnvironment: () => void =
    kept.atmosphere === true ? (): void => {} : suspendEnvironment(scene);
  const restoreGraphics: () => void =
    kept.graphics === true ? (): void => {} : hideSurfaceGraphic(scene);
  // A builder that throws returns no handle. Restore the scene state owned by
  // this boundary before reporting the failure.
  let handle: IAutoMovieRenderModeHandle;
  try {
    handle = build();
  } catch (error) {
    restoreRenderModeState(
      [restoreGraphics, restoreEnvironment, restoreFog, helpers.restore],
      { error },
    );
  }
  return {
    ...handle,
    // This boundary itself hides objects and suspends the image lighting.
    effects:
      handle.effects |
      AutoMovieRenderInspectionEffect.VISIBILITY |
      AutoMovieRenderInspectionEffect.MATERIAL,
    omitted: helpers.omitted,
    restore: restoreSceneRenderModeOnce((): void => {
      guardRenderModeRetirement(scene, {
        run: (): void => {
          restoreRenderModeState([
            handle.restore,
            restoreGraphics,
            restoreEnvironment,
            restoreFog,
            helpers.restore,
          ]);
        },
      });
    }),
  };
}

interface IKeptScene {
  /** Whether the fog and the image lighting stay. */
  readonly atmosphere?: boolean;

  /** Whether the graphics on surfaces are drawn. */
  readonly graphics?: boolean;
}
