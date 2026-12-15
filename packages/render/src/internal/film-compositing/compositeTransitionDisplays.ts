import type * as THREE from "three";

import type { AutoMovieRenderTransitionDisplays } from "../../scene/animation/AutoMovieRenderTransitionDisplays";
import type { ITransitionDisplays } from "./ITransitionDisplays";
import { renderFilmFrame } from "./renderFilmFrame";
import { replayTransitionDisplay } from "./replayTransitionDisplay";

/**
 * Composite the held layers onto the canvas: each layer names the slot its
 * picture was held in and carries its weight, outgoing first.
 *
 * Each layer's slot is replayed onto the canvas with a raw copy as that
 * layer's source and mixed in `renderDisplayComposite`: two complementary
 * layers dissolve, one fractional layer fades toward opaque black, or with
 * `transparent` toward alpha 0.
 */
export function compositeTransitionDisplays(
  displays: ITransitionDisplays,
  renderer: THREE.WebGLRenderer,
  layers: readonly AutoMovieRenderTransitionDisplays.IHeldLayer[],
  transparent: boolean,
): void {
  renderFilmFrame(
    renderer,
    { fade: displays.fade, dissolve: displays.dissolve },
    layers,
    "beauty",
    (layer: { slot: number; weight: number }): void =>
      replayTransitionDisplay(displays, renderer, layer.slot),
    undefined,
    transparent,
  );
}
