import type { IAutoMovieBicubicAtlasGeometry } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  IAutoMovieRecoveryUnsupportedDomain,
} from "../map/IAutoMovieRecoveryUnsupportedDomain";
import type {
  IAutoMovieRecoveryFieldComplexCounts,
} from "./IAutoMovieRecoveryFieldComplexCounts";
import type {
  IAutoMovieRecoveryFieldComplexPiece,
} from "./IAutoMovieRecoveryFieldComplexPiece";

/**
 * Assembled coefficient authority with explicit coverage. It contains no
 * topology of the original skin. The insides of the charts follow from their
 * named curves, so they are neither compared with a source surface nor checked
 * for self-intersection.
 */
export interface IAutoMovieRecoveryFieldComplex {
  /** Final shared coefficient atlas in model metres. */
  recipe: IAutoMovieBicubicAtlasGeometry;

  /** Retained patch provenance including owning chart. */
  sourcePieces: IAutoMovieRecoveryFieldComplexPiece[];

  /** Omitted domains and their original textual causes. */
  unsupported: IAutoMovieRecoveryUnsupportedDomain[];

  /** Actual requested, retained and shared populations. */
  counts: IAutoMovieRecoveryFieldComplexCounts;

  /** True only when no domain was omitted and observations were complete. */
  coverageComplete: boolean;

  /** Original producer observation completion. */
  observationComplete: boolean;

  /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
  findings?: readonly IAutoMovieRecoveryError.IAdmission[];
}
