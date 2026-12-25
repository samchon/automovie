import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { IAutoMovieSkinSurface } from "@automovie/interface";

/**
 * Lay a blend of solved surfaces over the rest shape of a drawn skin.
 *
 * What the call before displaced goes back to rest first.
 */
export interface ISkinWriter {
  /**
   * @param rest The rest positions of the mesh, metres.
   * @param reach The vertices that the entries of the correctives belong to.
   */
  (
    rest: ArrayLike<number>,
    reach: Int32Array,
    surfaces: readonly ISkinWriter.IShare[],
  ): void;
}
export namespace ISkinWriter {
  /** A surface and its share of the blend. */
  export interface IShare {
    readonly surface: IAutoMovieSkinSurface | AutoMovieGeometrySkinKeys.ISurface;
    readonly weight: number;
  }
}
