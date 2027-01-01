import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/** The reports of a page, written by the mount of its subject. */
export interface IInspectorReportStore extends IAutoMovieViewerInspectorReports {
  /** Keep appends private until a reader asks for an immutable snapshot. */
  appendIncident(incident: IAutoMovieViewerInspectorScene.IIncident): void;

  /** Notify readers once after one packet's ordered incident callbacks. */
  batchIncidents(work: () => void): void;

  /** Replace the report of one kind and tell its listeners. */
  publish<T>(kind: IAutoMovieViewerInspectorReports.IKind<T>, value: T): void;

  /** Forget the report of one kind, so its initial value is read again. */
  forget(
    kind: Pick<IAutoMovieViewerInspectorReports.IKind<unknown>, "id">,
  ): void;

  /** Forget every report, since none describes the next subject. */
  clear(): void;
}
