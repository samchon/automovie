import type {
  IAutoMovieRenderTextureResidency,
  IAutoMovieTransform,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderPopulationStats } from "./IAutoMovieRenderPopulationStats";

/** A population that is built, for a viewer host. */
export interface IAutoMovieRenderPopulationObject {
  /** The group to add to the scene, `population:<id>`. */
  object: THREE.Group;

  /** What the last update shows. */
  stats: IAutoMovieRenderPopulationStats;

  /**
   * The tables of the motions that the members repeat, for `runtimeTextures`.
   * There are none after a complete disposal.
   */
  describeTextureSources(): NonNullable<
    IAutoMovieRenderTextureResidency["runtimeTextures"]
  >;

  /**
   * Take the group out of the scene and release all that was built for it, once.
   * Models, loaded objects and heroes stay with the host. A failure is thrown
   * again at every call, and an update afterwards throws.
   */
  dispose(): void;

  /**
   * Place the population at a second of the shot, 0 when it is left out, and show
   * the members that the camera can see.
   */
  update(
    camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
    viewportHeight: number,
    time?: number,
    /** Where the shot itself has the node of each hero, before the population moves it. */
    heroSources?: ReadonlyMap<string, IAutoMovieTransform>,
  ): void;
}
