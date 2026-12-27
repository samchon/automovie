import type * as THREE from "three";

/**
 * GLSL that gives the light of one kind at a place in the air. `#` stands for
 * the light's index in every name.
 */
export interface IMediumShading<Light extends THREE.Light = THREE.Light> {
  /** Functions the statements call; equal texts are declared once. */
  readonly functions: readonly string[];

  /** The uniforms, one declaration a line. */
  readonly uniforms: string;

  /** Values of the uniforms that the functions declare for all lights at once. */
  readonly shared?: Readonly<Record<string, unknown>>;

  /**
   * Statements that narrow `float near` and `float far`, the metres along the
   * unit ray `ray` from `origin` between which the light can reach. They may
   * leave places the light misses, and must leave none out that it reaches.
   */
  readonly reach: string;

  /**
   * Where the light comes from, or null for light that falls alike everywhere.
   */
  readonly source: null | {
    /** Expression of its centre. */
    readonly centre: string;

    /**
     * Expression of the distance in metres within which its light stops growing
     * toward the centre.
     */
    readonly spread: string;
  };

  /**
   * Statements that declare `vec3 toward`, the unit direction from the place
   * `x` to the light, and `vec3 e`, the illuminance on a surface that faces it.
   */
  readonly statements: string;

  /**
   * Expression of whether the light has edges that the reach does not bound, as a
   * pattern has. Absent for a light that varies smoothly.
   */
  readonly edged?: string;

  /** Values of the uniforms, named without the index. */
  values(light: Light): Record<string, IMediumShading.Value>;
}

export namespace IMediumShading {
  /** What a uniform of a light holds. */
  export type Value = number | THREE.Vector3;
}
