import type * as THREE from "three";

import { disposeCartoonStage } from "../cartoon-drawing/disposeCartoonStage";
import { disposePanoramaFrame } from "../film-compositing/disposePanoramaFrame";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { disposeRepeatPool } from "../repeat-batching/disposeRepeatPool";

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
    (): void => disposeCartoonStage(renderer),
    (): void => disposeRepeatPool(renderer),
    (): void => disposePanoramaFrame(renderer),
    // Another renderer may acquire the same context. In particular a final
    // multiplicative outline leaves blending enabled on the canvas.
    (): void => renderer.resetState?.(),
    (): void => {
      renderer.dispose();
    },
  ]);
}
