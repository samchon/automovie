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

  /**
   * Statements that declare `vec3 toward`, the unit direction from the place
   * `x` to the light, and `vec3 e`, the illuminance on a surface that faces it.
   */
  readonly statements: string;

  /** Values of the uniforms, named without the index. */
  values(light: Light): Record<string, IMediumShading.Value>;
}

export namespace IMediumShading {
  /** What a uniform of a light holds. */
  export type Value = number | THREE.Vector3;
}
