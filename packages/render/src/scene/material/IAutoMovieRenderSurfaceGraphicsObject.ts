import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../lighting/IAutoMovieRenderFilmResponseRenderer";

/**
 * A shot's surface graphics, built and mounted on their props.
 *
 * The surface graphics builder returns it. The caller owns it until `dispose`.
 * Each track's root is named `surface-graphic:<node>/<surface>` and parented to
 * its prop's model object at the surface frame, so a host finds it by that name
 * in the scene it mounted, as the semantic mask does.
 */
export interface IAutoMovieRenderSurfaceGraphicsObject {
  /** Apply the selected keys and resolved screen clocks of the same retained shot before drawing its feeds and media layers. */
  apply(
    view: Pick<IAutoMovieFilmView, "shotId" | "surfaceGraphics"> & {
      readonly shotSecond?: number;
    },
  ): void;

  /**
   * Lazily fetch and index visible moving-footage assets needed by the last
   * `apply` view before synchronous `renderFeeds`. Offscreen screens, dark
   * clocks and `depth >= 1` calls return immediately with zero fetches and
   * zero frame decodes.
   */
  ready?(viewer?: THREE.Camera, depth?: number): Promise<void>;

  /**
   * Draw every shown feed, shot and moving-footage screen layer into its own
   * render target or frame texture at the scene's current placement; call it
   * after `apply` and the scene's own placement, before drawing the frame.
   * Inside a feed or shown shot (`depth >= 1`), every dynamic screen layer draws
   * as its graphic's background, so a screen never shows itself and dynamic
   * screens stay one level deep. The renderer's render target is restored.
   * Does nothing when no dynamic screen layer is shown.
   *
   * With `response`, the film's optics at the drawn second, each feed is drawn
   * through its own `AutoMovieRenderFilmResponseStage`, so the screen shows the
   * exposed, white-balanced, tone-mapped and graded picture a monitor would,
   * and the feed's material decodes that display picture, so its white emits
   * the graphic's `luminance`. A refused optics value throws naming `seconds`.
   * Without it the scene's linear light is drawn into the target as it is,
   * which suits only light values already scaled to a display.
   *
   * With `viewer`, the camera of the frame, a screen outside its view prepares
   * no shot, draws no feed and decodes no footage frame. Leave it out where
   * another view reads the screens too, as a bake of light probes does.
   */
  renderFeeds(
    renderer: IAutoMovieRenderFilmResponseRenderer,
    scene: THREE.Scene,
    camera: (id: string) => THREE.Camera | undefined,
    response?: IAutoMovieRenderSurfaceGraphicsObject.IResponsePass,
    viewer?: THREE.Camera,
    depth?: number,
  ): void;

  /**
   * Detach every root and release the geometries, materials, textures and feed
   * render targets the graphics own. Calling it again does nothing.
   */
  dispose(): void;
}

/** The film response pass a camera feed is drawn through. */
export namespace IAutoMovieRenderSurfaceGraphicsObject {
  /** The film response a camera feed is drawn through. */
  export interface IResponsePass {
    /** The film's camera response at the drawn second. */
    optics: IAutoMovieFilmOptics;
    /** The drawn second, which a refusal of `optics` names. */
    seconds: number;
  }
}
