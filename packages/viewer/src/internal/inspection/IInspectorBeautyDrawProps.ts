import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

/** What the inspector's beauty picture draws, and where. */
export interface IInspectorBeautyDrawProps {
  /**
   * The inspector's renderer.
   */
  renderer: IAutoMovieViewerInspectorSceneHost.IRenderer;

  /**
   * The created subject, placed at `seconds`.
   */
  instance: IAutoMovieRenderDrawScene;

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
}
