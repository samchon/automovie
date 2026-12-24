import type * as THREE from "three";

import type { IAutoMovieRenderSceneSoftProps } from "./IAutoMovieRenderSceneSoftProps";

/**
 * Result of building a scene: the `three.js` scene, its cameras (first is
 * default), and its lights indexed by id.
 */
export interface IAutoMovieRenderSceneObject {
  /** The built scene. */
  scene: THREE.Scene;

  /** Perspective cameras in declared order; the first is the host's default. */
  cameras: THREE.PerspectiveCamera[];

  /**
   * Built lights keyed by their {@link IAutoMovieLight.id}, the index
   * {@link applyLightMotion} resolves a shot's `lightMotions` against.
   */
  lights: Map<string, THREE.Light>;

  /**
   * Present when a caller supplies soft props to buildScene, including an empty
   * initial frame.
   */
  softProps?: IAutoMovieRenderSceneSoftProps;
}
