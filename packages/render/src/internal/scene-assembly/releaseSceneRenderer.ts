import type * as THREE from "three";

import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";

/**
 * Release the renderer, preserving its failure rather than reporting
 * successful cleanup. The fade and dissolve compositors belong to their owner
 * (`AutoMovieRenderTransitionDisplays`), which releases them in its own
 * `dispose`. Direct capture hosts retire their scene shadow targets before
 * this call; mounted hosts use releaseMountedViewer for that complete
 * lifecycle.
 */
export function releaseSceneRenderer(renderer: THREE.WebGLRenderer): void {
  return restoreRenderModeState([
    (): void => {
      renderer.dispose();
    },
  ]);
}
