import type { IAutoMovieIrradianceVolume } from "@automovie/interface";
import type * as THREE from "three";

/** The last probe bake and the request it answers. */
export interface IFilmProbeBake {
  /** The serialized box, spacing, layer and revision. */
  key: string;

  /** The baked grid. */
  volume: IAutoMovieIrradianceVolume;

  /**
   * The grid as nine RGBA float texels per probe row, validity in the first
   * texel's alpha.
   */
  texture: THREE.DataTexture;
}
