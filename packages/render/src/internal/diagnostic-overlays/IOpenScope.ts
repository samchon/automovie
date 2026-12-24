import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";
import type { IMutableCoverage } from "./IMutableCoverage";
import type { IMutableEpisode } from "./IMutableEpisode";

/**
 * The previous observation and open ranges for one continuity occurrence.
 */
export interface IOpenScope {
  /**
   * Last distinct sample seen for this occurrence.
   */
  packet: IAutoMovieInspectionDiagnostics;

  shotClock: IAutoMovieInspectionDiagnostics.ITime;

  /**
   * Episodes with checked coverage in that sample.
   */
  episodes: ITupleMap<IMutableEpisode>;

  /**
   * Coverage ranges with an observation in that sample.
   */
  coverage: Map<string, IMutableCoverage>;
}
