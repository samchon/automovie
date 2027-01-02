import type {
  IAutoMovieRecoveryOpenContinuationInterval,
} from "./IAutoMovieRecoveryOpenContinuationInterval";
import type {
  IAutoMovieRecoveryOpenContinuationStation,
} from "./IAutoMovieRecoveryOpenContinuationStation";

/**
 * Source-backed adjacency evidence and orientation for previously saved open
 * coefficients.
 */
export interface IAutoMovieRecoveryOpenContinuation {
  /** Caller-attested source revision shared with the observed mesh sections. */
  sourceIdentity: string;

  /** Caller-attested source selection identity shared with the mesh sections. */
  sourceSelectionIdentity: string;

  /** Ordered saved station coordinates, physical heights and cut sides. */
  stations: readonly IAutoMovieRecoveryOpenContinuationStation[];

  /** Ordered adjacency records for every consecutive pair of saved sections. */
  intervals: IAutoMovieRecoveryOpenContinuationInterval[];

  /**
   * Rows of saved open-arc material orientation. Each entry is signed or null
   * when unresolved.
   */
  orientations: (1 | -1 | null)[][];

  /** Source material and unresolved-group observations for the collection. */
  diagnostics: string[];

  /**
   * Physical tessellation resolution for eligible reconstructed open runs, in
   * millimetres.
   */
  resolutionMm: number;

  /** Safe upper limit on the generated vertices of one ordinary open run. */
  maxVerticesPerRun: number;

  /** Directed source frame when recorded by the observer. Older sidecars omit it. */
  frame?: {
    axis: readonly number[];
    reference: readonly number[];
    sourceOrientationSign: 1 | -1;
  };
}
