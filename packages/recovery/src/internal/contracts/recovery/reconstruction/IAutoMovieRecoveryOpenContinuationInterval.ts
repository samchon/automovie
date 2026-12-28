import type {
  IAutoMovieRecoveryOpenCurveGroup,
} from "../curve/IAutoMovieRecoveryOpenCurveGroup";
import type {
  IAutoMovieRecoveryOpenCurvePair,
} from "../curve/IAutoMovieRecoveryOpenCurvePair";
import type {
  IAutoMovieRecoveryOpenCurveTip,
} from "../curve/IAutoMovieRecoveryOpenCurveTip";

/**
 * Saved open-arc transport and unresolved incidence for one adjacent station
 * pair.
 */
export interface IAutoMovieRecoveryOpenContinuationInterval {
  /** Index of the earlier saved section and aligned report. */
  beforeSection: number;

  /** Index of the later saved section and aligned report. */
  afterSection: number;

  /** Ordinary one-to-one saved open-arc endpoints with admitted direction. */
  pairs: IAutoMovieRecoveryOpenCurvePair[];

  /** Points between the two cuts where a curve ends. Omitted where none does. */
  tips?: IAutoMovieRecoveryOpenCurveTip[];

  /** Retained unsupported arc incidences and their diagnoses. */
  unresolved: IAutoMovieRecoveryOpenCurveGroup[];
}
