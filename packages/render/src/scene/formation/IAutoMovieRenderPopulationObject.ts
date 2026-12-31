import type {
  IAutoMovieFilmView,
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
    /**
     * What carries `riders` now, in the frame that holds the group. A rider that is
     * not listed stands where its cues alone have it.
     */
    carried?: readonly IAutoMovieFilmView.ICarried[],
  ): void;

  /**
   * Tell how far a drawn member strays, at any moment, from the even straight way
   * between its places at two seconds of {@link update}. It follows from the cues and not
   * from samples, may be too large and never is too small.
   *
   * @returns Metres, 0 for a member that stands still, or `Infinity` when no bound is
   *   known, as while a layout cue acts, for a member that leaves or enters the picture,
   *   for one with several levels of detail and for a rider without its carrier.
   */
  straying(way: IAutoMovieRenderPopulationObject.IWay): number;
}

export namespace IAutoMovieRenderPopulationObject {
  /** One drawn member over a span of seconds, in a group that stands in the world. */
  export interface IWay {
    /** The mesh of the group that draws it at both ends. */
    readonly object: THREE.Object3D;

    readonly slot: number;

    /** Box around its drawn vertices, in its own axes. */
    readonly bounds: THREE.Box3;

    /** World matrix of these axes at `start`. */
    readonly world: THREE.Matrix4;

    /** Seconds of {@link update}, the end after the start. */
    readonly start: number;
    readonly end: number;

    /** What carries one of `riders` all through the span. Left out, nothing is known of it. */
    readonly carrier?: IAutoMovieRenderPopulationObject.ICarrier;
  }

  /** How the carrier of a member moves over a span. */
  export interface ICarrier {
    /** How far a point strays that is fixed to the carrier where the member stands at the start, metres. */
    readonly straying: number;

    /** Greatest distance of such a point from the origin of the world at either end, metres. */
    readonly extent: number;
  }
}
