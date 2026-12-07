import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { resolveInspectionCameraView } from "../camera-inspection/resolveInspectionCameraView";
import type { IDrawBeauty } from "../film-compositing/IDrawBeauty";
import type { IDrawPlacement } from "./IDrawPlacement";
import { createDrawInspection } from "./createDrawInspection";

/**
 * The created subject and the page's renderer.
 */
export interface ILoaded {
  /**
   * The subject's name.
   */
  name: string;

  /**
   * The created subject.
   */
  scene: IAutoMovieRenderDrawScene;

  /**
   * The renderer, on a canvas never attached to the document.
   */
  renderer: THREE.WebGLRenderer;

  /** Logical renderer size read before each raster configuration. */
  rasterSize: THREE.Vector2;

  /**
   * The subject's placement, inspection and dialogue mouths.
   */
  placement: IDrawPlacement;

  /** Stock inspection reuse for consecutive draws on this page. */
  inspection: ReturnType<typeof createDrawInspection>;

  /**
   * The beauty pass's stages and a transition's held layers; they allocate
   * nothing for a subject that never asks for them.
   */
  beauty: IDrawBeauty;

  /** The beauty stages as a picture draws through them, bound once. */
  port: AutoMovieRenderDrawFilm.IBeauty;

  /** The shown picture, including its picks and camera record. */
  resolveView: typeof resolveInspectionCameraView;

  /** Preparation draws a held transition layer or shutter samples. */
  resolvePreparedView: typeof resolveInspectionCameraView;
}
