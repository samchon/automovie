import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/**
 * A run of observations of one confirmed finding while its last and worst
 * witness can still advance.
 */
export interface IInspectorDiagnosticEpisode {
  /** The diagnostic scope the finding belongs to. */
  scope: string;

  /** How the run's samples link: by neighboring frames or by playback. */
  basis: IAutoMovieViewerInspectorScene.EpisodeBasis;

  /** The run's first observation. */
  first: IAutoMovieInspectionDiagnostics.IObservation;

  /** The painted sample the run started at. */
  firstSample: IAutoMovieInspectionDiagnostics.ITime;

  /** The observation with the highest witness rank so far. */
  worst: IAutoMovieInspectionDiagnostics.IObservation;

  /** The run's latest painted sample. */
  last: IAutoMovieInspectionDiagnostics.ITime;

  /** How many painted samples the run joins. */
  samples: number;

  /** Whether the run's check succeeded at its latest sample. */
  checked: boolean;

  /** Whether the run includes a sample not seen in the recent history. */
  fresh: boolean;
}
