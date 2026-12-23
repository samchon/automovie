import type * as THREE from "three";

/** From where soft props are drawn, so that near ones get finer sections. */
export interface IAutoMovieRenderSoftPropView {
  /** The camera at its place for this instant, its matrices current. */
  readonly camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;

  /**
   * Height of the picture, pixels.
   *
   * @exclusiveMinimum 0
   */
  readonly height: number;
}
