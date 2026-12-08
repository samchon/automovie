import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticEpisode } from "./IInspectorDiagnosticEpisode";
import type { IInspectorDiagnosticSample } from "./IInspectorDiagnosticSample";
import type { IInspectorDiagnosticSeen } from "./IInspectorDiagnosticSeen";

/**
 * A mount's diagnostic log: where it reports, the open runs of confirmed
 * findings, the bounded recent history and the previous painted sample.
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
   * The recently seen samples, oldest first.
   */
  readonly recent: IInspectorDiagnosticSeen[];

  /**
   * The previous painted sample, before the first none.
   */
  previous: IInspectorDiagnosticSample | undefined;
}
