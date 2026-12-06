import type {
  IAutoMovieRetainedWorldRootComparisonIncomparable,
  IAutoMovieRetainedWorldRootComparisonMissing,
  IAutoMovieRetainedWorldRootComparisonStale,
  IAutoMovieRetainedWorldRootComparisonUnsupported,
} from "@automovie/interface";

import type { IWorldRootAdmitted } from "./IWorldRootAdmitted";

export type WorldRootAdmission =
  | IWorldRootAdmitted
  | IAutoMovieRetainedWorldRootComparisonMissing
  | IAutoMovieRetainedWorldRootComparisonStale
  | IAutoMovieRetainedWorldRootComparisonUnsupported
  | IAutoMovieRetainedWorldRootComparisonIncomparable;
