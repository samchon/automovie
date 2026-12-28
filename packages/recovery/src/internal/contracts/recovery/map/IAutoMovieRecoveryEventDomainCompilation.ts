import type { IAutoMovieBicubicAtlasGeometry } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  IAutoMovieRecoveryChartSourcePiece,
} from "../chart/IAutoMovieRecoveryChartSourcePiece";

/**
 * Successful local Coons chart compilation with exact boundary authority and
 * provenance.
 */

export interface IAutoMovieRecoveryEventDomainCompilation {
  /**
   * Discriminates a completed coefficient compilation; this is not a
   * surface-fidelity claim.
   */
  complete: true;

  /** Independent coefficient atlas with positions in metres. */
  recipe: IAutoMovieBicubicAtlasGeometry;

  /** Sorted actual local U partition knots. */
  u: number[];

  /** Sorted actual local V partition knots. */
  v: number[];

  /** Per-patch native boundary provenance. */
  sourcePieces: IAutoMovieRecoveryChartSourcePiece[];

  /**
   * Largest checked endpoint disagreement before exact equality admission,
   * millimetres.
   */
  maximumConstructedSharedEndpointDifferenceMm: number;

  /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
  findings?: readonly IAutoMovieRecoveryError.IAdmission[];
}
