import type {
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieInspectionPickHit,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

/**
 * What an owner of drawn objects tells of a point picked on one of them.
 *
 * A subject lists its describers in its draw scene. The render already tells
 * the scene node, the copy of an instanced batch, the bone of a skin and the
 * material, so a describer adds what only its owner knows.
 *
 * ```ts
 * const wheels: IAutoMovieRenderPickDescriber = {
 *   id: "car.wheels",
 *   describe: ({ object }) =>
 *     object.userData.wheel === undefined
 *       ? []
 *       : [{ id: "wheel", label: "wheel", value: object.userData.wheel }],
 * };
 * ```
 */
export interface IAutoMovieRenderPickDescriber {
  /** The describer's name, by which a failure of it is told. */
  readonly id: string;

  /**
   * Tell what is known of the hit, or nothing for an object of someone else.
   * What it throws is reported with the pick, and the others still answer.
   */
  readonly describe: (
    hit: IAutoMovieRenderPickDescriber.IHit,
  ) => readonly IAutoMovieInspectionPickHit.IAttribute[];
}

/** What a describer reads. */
export namespace IAutoMovieRenderPickDescriber {
  /** One picked triangle of the settled scene, borrowed for the call. */
  export interface IHit {
    /** The mesh hit. */
    readonly object: THREE.Mesh;

    /** Its inspection path; for one copy of a batch, the copy's own. */
    readonly path: string;

    /** Name of the scene's direct child it belongs to; empty when unnamed. */
    readonly node: string;

    /**
     * The copy hit in an instanced batch, by the number its generator gave it
     * or the member id its declaration did; absent for any other mesh.
     */
    readonly instance?: number | string;

    /** The material the triangle is drawn with. */
    readonly material: THREE.Material;

    /** The mesh's own vertex index of each corner of the triangle. */
    readonly vertices: readonly [number, number, number];

    /** The posed corners in world metres, three numbers each, in that order. */
    readonly corners: readonly number[];

    /** Weights of the three corners at the hit. */
    readonly barycentric: readonly [number, number, number];

    /** World point of the hit, metres. */
    readonly point: IAutoMovieVector3;

    /** The hit as a point of its surface. */
    readonly surface: IAutoMovieDrawnSurfacePoint;
  }
}
