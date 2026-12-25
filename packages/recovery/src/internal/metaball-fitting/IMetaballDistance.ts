import type { AutoMovieGeometryMetaball } from "@automovie/geometry";

/** Signed distance from a field's surface to one sample, positive outside. */
export type IMetaballDistance =
  | IMetaballDistance.IField
  | IMetaballDistance.IBall
  | IMetaballDistance.IBound;

export namespace IMetaballDistance {
  /**
   * First-order distance `3 u² (1 - u) / |gradient|` on the cube-root field
   * `u = density^(1/3)`.
   */
  export interface IField {
    type: "field";
    /** In metres. */
    value: number;
    sample: AutoMovieGeometryMetaball.ISample;
    /**
     * Length of the density's gradient, per metre.
     *
     * @exclusiveMinimum 0
     */
    slope: number;
    /**
     * Cube root of `sample.density`.
     *
     * @exclusiveMinimum 0
     */
    cubeRoot: number;
  }

  /** Distance to the visible sphere of one ball. */
  export interface IBall {
    type: "ball";
    /** In metres. */
    value: number;
    /** Index of the ball. */
    ball: number;
  }

  /** The field is stationary at the sample, so only a bound is known. */
  export interface IBound {
    type: "bound";
    /** In metres. */
    value: number;
  }
}
