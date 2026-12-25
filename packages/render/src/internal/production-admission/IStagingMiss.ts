import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

/** One thing that a staging did not reach, on the clock of its motion. */
export interface IStagingMiss {
  /** The outcome, or what else the report says of it. */
  readonly code: string;

  /** Ids of the bodies concerned. */
  readonly bodies: readonly string[];

  /** Seconds that it speaks of. A single moment has equal ends. */
  readonly interval: IAutoMovieMotionInterval;

  /** The second at which it is worst, or `null`. */
  readonly worst: number | null;

  readonly message: string;

  /** How much is missing, where the report says it. */
  readonly remains?: IAutoMovieInspectionDiagnostics.IMeasurement;
}
