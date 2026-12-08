import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import type * as THREE from "three";

/** The last probe bake and the request it answers. */
export interface IFilmProbeBake {
  /** A copy of the box, spacing, layer and revision the bake answers. */
  request: Pick<
    IAutoMovieFilmShading.IProbes,
    "min" | "max" | "spacing" | "layer" | "revision"
  >;

  /** The baked grid. */
  volume: IAutoMovieIrradianceVolume;

  /**
   * The grid as nine RGBA float texels per probe row, validity in the first
   * texel's alpha.
   */
  texture: THREE.DataTexture;
}
