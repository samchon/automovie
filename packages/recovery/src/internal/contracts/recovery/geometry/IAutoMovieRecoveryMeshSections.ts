import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import type {
  IAutoMovieRecoveryInput,
} from "../reconstruction/IAutoMovieRecoveryInput";
import type {
  IAutoMovieRecoveryLevel,
} from "../reconstruction/IAutoMovieRecoveryLevel";
import type {
  IAutoMovieRecoverySectionCoverage,
} from "../reconstruction/IAutoMovieRecoverySectionCoverage";
import type {
  IAutoMovieRecoverySectionReport,
} from "../reconstruction/IAutoMovieRecoverySectionReport";
import type {
  IAutoMovieRecoverySectionSummary,
} from "../reconstruction/IAutoMovieRecoverySectionSummary";
import type {
  IAutoMovieRecoveryUnconsumedEvent,
} from "../reconstruction/IAutoMovieRecoveryUnconsumedEvent";
import type {
  IAutoMovieRecoveryTopologyGap,
} from "./IAutoMovieRecoveryTopologyGap";

/**
 * Collected automatic section extraction with fitted loft input, source
 * observations and coverage.
 */
export interface IAutoMovieRecoveryMeshSections {
  /**
   * Retained closed loops, admitted events and observed adjacent-station groups
   * for contour lofting.
   */
  loft: IAutoMovieContourLoft64;

  /** Per-station observation reports in the same order as the loft sections. */
  reports: IAutoMovieRecoverySectionReport[];

  /** Collection-wide findings from automatic station and source observation. */
  diagnostics: string[];

  /**
   * Observed event preimages for which no supported closed continuation was
   * established.
   */
  topologyGaps: IAutoMovieRecoveryTopologyGap[];

  /**
   * Heights with two sections in one plane. A saved bundle without them has
   * none.
   */
  levels?: IAutoMovieRecoveryLevel[];

  /** Observed critical events without an admitted reconstruction declaration. */
  unconsumedEvents: IAutoMovieRecoveryUnconsumedEvent[];

  /**
   * Observation settings needed to compare or consume this saved bundle,
   * excluding source triangles and positions. Optional caller-attested source
   * and selection identities are carried when the input supplied them.
   */
  policy: Omit<IAutoMovieRecoveryInput, "verticesMm" | "triangles">;

  /** Counts measured from the retained extraction and its original observations. */
  summary: IAutoMovieRecoverySectionSummary;

  /** Explicit incomplete coverage for a bounded computational station prefix. */
  coverage?: IAutoMovieRecoverySectionCoverage;
}
