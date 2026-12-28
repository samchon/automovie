import type { IAutoMovieRigLooseVolume } from "@automovie/interface";

import type { ILooseMatter } from "./ILooseMatter";

/** One soft volume with everything that its shape without strain tells. */
export interface ILooseVolume extends ILooseMatter {
  /** What the rig declares. */
  readonly volume: IAutoMovieRigLooseVolume;

  /** Cubic metres of each tetrahedron without strain. */
  readonly sizes: Float64Array;

  /** Sign of each signed rest volume, or zero for an invalid reference cell. */
  readonly orientations: Int8Array;

  /**
   * How the places of the corners make up the change of shape: three numbers for each corner,
   * twelve for each tetrahedron, per metre. Without strain their products with the places add up to
   * the unit matrix.
   */
  readonly slopes: Float64Array;
}
