import type { AutoMovieRenderInspectionMarks } from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticEpisode } from "./IInspectorDiagnosticEpisode";
import type { IInspectorDiagnosticSample } from "./IInspectorDiagnosticSample";

/**
 * A mount's diagnostic log: where it reports, the open runs of confirmed
 * findings, where each finding was seen and the previous painted sample.
 */
export interface IInspectorDiagnosticLog {
  /**
   * How to publish a new incident and a closed observed span.
   */
  readonly report: Pick<
    IAutoMovieViewerInspectorScene.IReport,
    "diagnosticIncident"
  >;

  /**
   * The open runs by finding identity.
   */
  active: Map<string, IInspectorDiagnosticEpisode>;

  /**
   * Where each finding was seen, by finding identity.
   */
  readonly seen: Map<string, IInspectorDiagnosticLog.ISeen>;

  /**
   * The previous painted sample, before the first none.
   */
  previous: IInspectorDiagnosticSample | undefined;

  /** What the next sample goes on with, before the first sample none. */
  open: AutoMovieRenderInspectionMarks.IOpenEpisodes | undefined;
}

/** What a diagnostic log keeps. */
export namespace IInspectorDiagnosticLog {
  /**
   * The separate stretches one finding was seen in, each list ascending: one
   * entry per incident, not per sample.
   */
  export interface ISeen {
    /** Whole output frames, of samples that have one. */
    readonly frames: [first: number, last: number][];

    /** Film seconds, of samples without an output frame. */
    readonly seconds: [first: number, last: number][];
  }
}
