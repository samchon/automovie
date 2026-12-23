import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderPass,
} from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

/** What one of the inspector's pictures draws, and where. */
export interface IInspectorPassDrawProps {
  /**
   * The inspector's renderer.
   */
  renderer: IAutoMovieViewerInspectorSceneHost.IRenderer;

  /**
   * That renderer as a WebGL one, or null when it is not.
   */
  compositor: THREE.WebGLRenderer | null;

  /**
   * The created subject, placed at `seconds`, with the pass applied.
   */
  instance: IAutoMovieRenderDrawScene;

  /**
   * The pass the picture is drawn in.
   */
  pass: IAutoMovieRenderPass;

  /**
   * Settings of the pass in the text of a request; its defaults when absent.
   */
  settings?: string;

  /**
   * The camera drawn through.
   */
  camera: THREE.Camera;

  /**
   * The drawn second.
   */
  seconds: number;

  /**
   * Drawn raster width in device pixels.
   */
  width: number;

  /**
   * Drawn raster height in device pixels.
   */
  height: number;

  /**
   * Drawn pixels per side of a pixel of the picture; one when absent.
   */
  supersample?: number;

  /**
   * The optics the second's samples were just drawn with, whose average the
   * picture then shows; absent draws the placed second as one sample.
   */
  sampled?: IAutoMovieFilmOptics;
}
