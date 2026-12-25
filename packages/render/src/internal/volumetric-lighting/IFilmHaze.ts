import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";

/** What one march left for the surfaces that are drawn after it. */
export interface IFilmHaze {
  /** The marched picture. */
  readonly picture: THREE.Texture;

  /**
   * Of each pixel: the light the media send to the camera up to the surface that
   * the depth holds, and the share of that surface's light that arrives.
   */
  readonly light: THREE.Texture;

  /** What the shader patches of those surfaces read. */
  readonly cells: IFilmHaze.ICells;

  /** Patch of a surface that covers what lies behind it. */
  readonly over: IAutoMovieRenderMaterialShaderPatch;

  /** Patch of a surface that adds its light to what lies behind it. */
  readonly added: IAutoMovieRenderMaterialShaderPatch;
}

export namespace IFilmHaze {
  /** The uniforms by the name that `writeMediumWay` gives them, and three more. */
  export type ICells = Record<string, THREE.IUniform> & {
    /** 1 while a marched picture is under the draw. */
    readonly automovieHazeOn: THREE.IUniform<number>;

    /** {@link IFilmHaze.light}. */
    readonly automovieHazeLight: THREE.IUniform<THREE.Texture | null>;

    /** Size of the picture in pixels. */
    readonly automovieHazeSize: THREE.IUniform<THREE.Vector2>;
  };
}
