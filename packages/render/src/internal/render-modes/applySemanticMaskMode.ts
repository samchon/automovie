import type { IAutoMovieSemanticMaskBinding } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSemanticMask } from "../../scene/AutoMovieRenderSemanticMask";
import type { IAutoMovieRenderModeHandle } from "../../scene/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderSemanticMaskHandle } from "../../scene/IAutoMovieRenderSemanticMaskHandle";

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
    AutoMovieRenderSemanticMask.apply({
      scene,
      design: binding.design,
      mask: binding.mask,
    });
  return {
    mode: "mask",
    semantic: {
      painted: handle.painted,
      unaddressed: handle.unaddressed,
      unresolved: handle.unresolved,
    },
    restore: handle.restore,
  };
}
