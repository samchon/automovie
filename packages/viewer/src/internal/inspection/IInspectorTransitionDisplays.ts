import type { IAutoMovieFilmColorLayer } from "@automovie/interface";
import type { AutoMovieRenderTransitionDisplays } from "@automovie/render";
import type * as THREE from "three";

/**
 * The part of `AutoMovieRenderTransitionDisplays` a transition drives: the
 * held layers of the planned picture and its overlay, the scene a composited
 * picture's witness cubes are attached to.
 *
 * @template TRenderer The renderer the layers are held and composited with.
 */
export interface IInspectorTransitionDisplays<TRenderer> {
  /** The scene drawn over the composite at full strength. */
  readonly overlay: THREE.Scene;

  /** Copy the canvas picture the last draw left into `slot`. */
  hold(renderer: TRenderer, slot: number): void;

  /** Composite the held layers and plain colours onto the canvas by their weights. */
  composite(
    renderer: TRenderer,
    layers: readonly (AutoMovieRenderTransitionDisplays.IHeldLayer | IAutoMovieFilmColorLayer)[],
    transparent: boolean,
  ): void;

  /** Draw `overlay` over the canvas through `camera`, without clearing. */
  over(renderer: TRenderer, camera: THREE.Camera): void;

  /** Release the held copies. */
  dispose(): void;
}
