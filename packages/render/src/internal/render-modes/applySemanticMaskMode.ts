import type { IAutoMovieSemanticMaskBinding } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderSemanticMaskHandle } from "../../scene/viewer/IAutoMovieRenderSemanticMaskHandle";
import { applySceneSemanticMask } from "../semantic-mask/applySceneSemanticMask";

/**
 * Mask pass over the stable semantic palette the scene was handed.
 *
 * The semantic installer suspends fog, image lighting, background and non-mesh
 * renderables and restores their borrowed state. Coverage counts scene
 * membership and palette resolution, independently of rasterized pixels.
 */
export function applySemanticMaskMode(
  scene: THREE.Scene,
  binding: IAutoMovieSemanticMaskBinding,
): IAutoMovieRenderModeHandle {
  const handle: IAutoMovieRenderSemanticMaskHandle =
    applySceneSemanticMask({
      scene,
      design: binding.design,
      mask: binding.mask,
    });
  return {
    mode: "mask",
    effects:
      AutoMovieRenderInspectionEffect.MATERIAL |
      AutoMovieRenderInspectionEffect.VISIBILITY,
    semantic: {
      painted: handle.painted,
      unaddressed: handle.unaddressed,
      unresolved: handle.unresolved,
    },
    omitted: handle.omitted,
    restore: handle.restore,
  };
}
