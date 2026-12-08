import type { Material, Texture } from "three";

/**
 * Material fields read by the inspection displacement check.
 */
export interface IMaterialWithDisplacement extends Material {
  /**
   * The displacement texture, when the material has one.
   */
  readonly displacementMap?: Texture | null;
}
