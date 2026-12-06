import type * as THREE from "three";

/**
 * The base-colour fields a three.js surface material may carry; each is checked
 * at runtime before use.
 */
export interface IBaseColorSource extends THREE.Material {
  /**
   * The linear base-colour factor of a standard, physical, basic, Lambert or
   * Phong material.
   */
  color?: THREE.Color;

  /**
   * The sRGB base-colour texture multiplied by the factor.
   */
  map?: THREE.Texture | null;

  /**
   * The texture whose green channel scales opacity.
   */
  alphaMap?: THREE.Texture | null;
}
