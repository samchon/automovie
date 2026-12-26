import type * as THREE from "three";

/**
 * Prepared paint of one material. A copy borrows the same immutable
 * colours, patterns and texture. Only a print screen needs a per-view uniform.
 */
export interface ICartoonIllustration {
  /** Shader operations and palette size. Uniform edits retain this program. */
  readonly revision: string;

  /** Local detail radius in line widths. Zero bypasses texture softening. */
  readonly detail?: number;

  /** Uniforms read only by the cartoon copy of this material. */
  readonly uniforms: ICartoonIllustration.IUniforms;
}

/** Prepared inputs of the selected operations. */
export namespace ICartoonIllustration {
  /** Pattern axes are the rotated unit X vector divided by the period. */
  export interface IUniforms {
    readonly automovieMatcap?: THREE.IUniform<THREE.Texture>;
    readonly automovieToneIntervals?: THREE.IUniform<number>;
    readonly automoviePalette?: THREE.IUniform<THREE.Color[]>;
    readonly automovieHatchAxis?: THREE.IUniform<THREE.Vector2>;
    readonly automovieHatchInk?: THREE.IUniform<THREE.Vector4>;
    readonly automovieDotAxis?: THREE.IUniform<THREE.Vector2>;
    readonly automovieDotInk?: THREE.IUniform<THREE.Vector4>;
    readonly automovieDotRadius?: THREE.IUniform<number>;
  }
}
