import type { IAutoMovieFilmLook } from "@automovie/interface";
import type * as THREE from "three";

/** The tables of one look as the final pass reads them. */
export interface IFilmLookTextures {
  /** The look they were made from. */
  readonly look: IAutoMovieFilmLook;

  /** The channels' own table, its entries in rows, or null without one. */
  readonly curves: THREE.DataTexture | null;

  /** The table of the three channels together, or null without one. */
  readonly lattice: THREE.Data3DTexture | null;
}
