import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";

/** The reports of a page, written by the mount of its subject. */
export interface IInspectorReportStore extends IAutoMovieViewerInspectorReports {
  /** Replace the report of one kind and tell its listeners. */
  publish<T>(kind: IAutoMovieViewerInspectorReports.IKind<T>, value: T): void;

  /** Forget the report of one kind, so its initial value is read again. */
  forget(
    kind: Pick<IAutoMovieViewerInspectorReports.IKind<unknown>, "id">,
  ): void;

  /** Forget every report, since none describes the next subject. */
  clear(): void;
}
