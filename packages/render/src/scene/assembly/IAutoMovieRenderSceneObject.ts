import type * as THREE from "three";

import type { IEnvironmentDrawGroups } from "../../internal/scene-assembly/IEnvironmentDrawGroups";
import type { IAutoMovieRenderSceneSoftProps } from "./IAutoMovieRenderSceneSoftProps";

/**
 * Result of building a scene: the `three.js` scene, its cameras (first is
 * default), and its lights indexed by id.
 */
export interface IAutoMovieRenderSceneObject {
  /** The built scene. */
  scene: THREE.Scene;

  /**
   * Cameras in declared order, each of the class that its projection needs; the
   * first is the host's default.
   */
  cameras: THREE.Camera[];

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

  /**
   * Explicitly owned light-pattern texture array and slot bindings for the
   * scene's point and spot lights; call `dispose()` when retiring the scene.
   */
  readonly lightPatterns?: {
    readonly dispose: () => void;
  };

  /**
   * Shared prepared environment prototype and repeated rigid placement draw
   * groups mounted into this scene when supplied to `buildScene`.
   */
  readonly environmentDrawGroups?: IEnvironmentDrawGroups;
}
