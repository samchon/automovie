import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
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

  /**
   * What led to the newest instant, so that another packet of that instant
   * replaces the earlier ones. Before the first sample none.
   */
  base: IInspectorDiagnosticLog.IBase | undefined;

  /**
   * Runs that the newest packet ended while its checks were unfinished. They
   * are told when the playhead leaves the instant.
   */
  held: IInspectorDiagnosticEpisode[];
}

/** What a diagnostic log keeps. */
export namespace IInspectorDiagnosticLog {
  /** The state before the newest instant. */
  export interface IBase {
    /** The sample before the instant. */
    readonly previous: IInspectorDiagnosticSample | undefined;

    /** What that sample left to go on with. */
    readonly open: AutoMovieRenderInspectionMarks.IOpenEpisodes | undefined;

    /** The runs open then, each with what it held before the instant. */
    readonly active: ReadonlyMap<
      string,
      {
        readonly run: IInspectorDiagnosticEpisode;
        readonly episode: IAutoMovieInspectionDiagnostics.IEpisode;
        readonly fresh: boolean;
      }
    >;

    /** The runs of then that were already told as ended. */
    readonly told: Set<IInspectorDiagnosticEpisode>;

    /** Opening observation of each finding at this instant, kept across revisions. */
    readonly openings: Map<string, IAutoMovieInspectionDiagnostics.IObservation>;

    /** New evidence at this instant survives even an intervening clean revision. */
    readonly observed: Set<string>;
  }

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
