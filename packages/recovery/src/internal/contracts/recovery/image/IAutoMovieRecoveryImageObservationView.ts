import type {
  IAutoMovieRecoveryImageChart,
} from "../chart/IAutoMovieRecoveryImageChart";
import type {
  IAutoMovieRecoveryImageObservationRow,
} from "./IAutoMovieRecoveryImageObservationRow";
import type {
  IAutoMovieRecoveryImageOutline,
} from "./IAutoMovieRecoveryImageOutline";

/**
 * Retain the original supplied image chart with its measured outlines, its
 * foreground rows and half-pixel quantization in millimetres. Rows follow
 * increasing physical Y.
 */
export interface IAutoMovieRecoveryImageObservationView extends IAutoMovieRecoveryImageChart {
  /**
   * Every edge of the foreground, ordered by part with the holes last. An
   * observed view has at least one.
   */
  outlines: IAutoMovieRecoveryImageOutline[];

  /**
   * Outer extent of the foreground in every occupied pixel row, ordered by
   * strictly increasing physical Y. An empty row between two parts leaves a
   * gap.
   */
  rows: IAutoMovieRecoveryImageObservationRow[];

  /**
   * Half the supplied pixel pitch in millimetres, representing ideal pixel
   * quantization.
   */
  quantizationMm: number;
}
