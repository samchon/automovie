import type {
  IAutoMovieRecoveryObservedInteriorPoint,
} from "./IAutoMovieRecoveryObservedInteriorPoint";
import type {
  IAutoMovieRecoveryObservedPoint,
} from "./IAutoMovieRecoveryObservedPoint";

/** Closed point-origin choices for a transported geometric observation chart. */
export type IAutoMovieRecoveryObservationProvenance =
  | IAutoMovieRecoveryObservedPoint
  | IAutoMovieRecoveryObservedInteriorPoint;
