import type {
  AutoMovieTextureBinding,
  IAutoMovieMaterial,
} from "@automovie/interface";
import type * as THREE from "three";

/** What an input of a material may read besides its own value. */
export interface IMaterialInputContext {
  /** The declared material. */
  readonly material: IAutoMovieMaterial;

  /** How its opacity is drawn. */
  readonly alphaMode: string;

  /**
   * The texture of a binding in the colour space of its slot, or null for an
   * absent binding and for one nobody resolves.
   */
  readonly texture: (
    binding: AutoMovieTextureBinding | null | undefined,
    colorSpace: "srgb" | "linear",
  ) => THREE.Texture | null;
}
