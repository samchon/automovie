import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/**
 * An open run of one confirmed finding, with what the log still has to tell
 * of it.
 */
export interface IInspectorDiagnosticEpisode {
  /**
   * The run as `AutoMovieRenderInspectionMarks.extendEpisodes` advances it, the
   * same object as long as it goes on.
   */
  readonly episode: IAutoMovieInspectionDiagnostics.IEpisode;

  /** How the run's samples link: by neighboring frames or by playback. */
  readonly basis: IAutoMovieViewerInspectorScene.EpisodeBasis;

  /** The painted sample the run started at. */
  readonly firstSample: IAutoMovieInspectionDiagnostics.ITime;

  /** Whether the run includes a sample not seen in the recent history. */
  fresh: boolean;
}
