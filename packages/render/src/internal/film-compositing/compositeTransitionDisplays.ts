import type { IAutoMovieFilmColorLayer } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderTransitionDisplays } from "../../scene/animation/AutoMovieRenderTransitionDisplays";
import type { ITransitionDisplays } from "./ITransitionDisplays";
import { renderFilmFrame } from "./renderFilmFrame";
import { replayTransitionDisplay } from "./replayTransitionDisplay";

/**
 * Composite the held layers and plain colours onto the canvas: each layer names
 * the slot its picture was held in and carries its weight.
 *
 * Each layer's slot is replayed onto the canvas with a raw copy as that
 * layer's source and mixed in `renderDisplayComposite` at its weight, inside its
 * window if it has one. What the weights leave is opaque black, or with
 * `transparent` a pixel of alpha 0.
 */
export function compositeTransitionDisplays(
  displays: ITransitionDisplays,
  renderer: THREE.WebGLRenderer,
  layers: readonly (
    | AutoMovieRenderTransitionDisplays.IHeldLayer
    | IAutoMovieFilmColorLayer
  )[],
  transparent: boolean,
): void {
  const rest: number = 1 - layers.reduce(
    (sum: number, layer): number =>
      "slot" in layer && layer.window ? sum : sum + layer.weight, 0);
  renderFilmFrame<AutoMovieRenderTransitionDisplays.IHeldLayer>(
    renderer,
    { fade: displays.fade, dissolve: displays.dissolve },
    layers.length > 1 && rest > layers.length * Number.EPSILON
      ? [
          ...layers,
          {
            type: "color",
            weight: rest,
            color: { r: 0, g: 0, b: 0, a: transparent ? 0 : 1, hex: "#000000" },
          },
        ]
      : layers,
    (layer: { slot: number; weight: number }): void =>
      replayTransitionDisplay(displays, renderer, layer.slot),
    undefined,
    transparent,
  );
}
