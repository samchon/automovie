import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IInspectorPlayhead } from "./IInspectorPlayhead";

/**
 * A painted diagnostic sample and how the playhead reached it.
 */
export interface IInspectorDiagnosticSample extends IInspectorPlayhead {
  /** The diagnostic scope the sample was painted in. */
  scope: string;

  /** The sample's film time and output frame. */
  time: IAutoMovieInspectionDiagnostics.ITime;

  /**
   * The sample that anchored the current continuous shot clock run; defaults to
   * `time` when absent.
   */
  shotClock?: IAutoMovieInspectionDiagnostics.ITime;
}
