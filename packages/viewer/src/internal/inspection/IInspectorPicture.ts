import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import type {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawFilm,
} from "@automovie/render";
import type * as THREE from "three";

/**
 * How one picture of the canvas is drawn at the second its subject was last
 * placed at, as `placeInspectorPictures` prepares it with the film drawing that
 * the draw page delivers with.
 */
export interface IInspectorPicture {
  /**
   * The mount's film stages with the held layers of this picture and its
   * overlay, or null without a WebGL renderer.
   */
  readonly beauty: AutoMovieRenderDrawFilm.IHeldBeauty | null;

  /** The colour of a film gap at the second, or absent. */
  filler?: AutoMovieRenderDraw.IPlanPicture["filler"];

  /** The shown layer of the second, or null outside a transition. */
  shown: IAutoMoviePlaybackLayer | null;

  /**
   * The shot the picture shows alone where the film mixes it with others, or
   * null.
   */
  alone: string | null;

  /** Whether the picture composites a transition's layers. */
  composites: boolean;

  /**
   * Draw the picture onto the canvas once the shown layer is placed and the
   * inspection of its pass is in force, or null without a WebGL renderer.
   */
  draw: ((camera: THREE.Camera) => void) | null;
}
