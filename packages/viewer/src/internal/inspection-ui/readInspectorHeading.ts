import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import { messageOfInspectorError } from "../inspection/messageOfInspectorError";

/**
 * Ask a panel whether it applies, what stands beside its title and whether it
 * is open, and note which reports it read to answer. A panel that throws
 * applies, with its error in place of its content.
 */
export function readInspectorHeading(
  panel: IAutoMovieViewerInspectorPanel,
  context: IAutoMovieViewerInspectorPanel.IContext,
): IInspectorHeading {
  const reads: Map<string, IInspectorHeading.IRead> = new Map();
  const { reports }: IAutoMovieViewerInspectorPanel.IContext = context;
  const noted: IAutoMovieViewerInspectorPanel.IContext = {
    ...context,
    reports: {
      read: <T>(kind: IAutoMovieViewerInspectorReports.IKind<T>): T => {
        const value: T = reports.read(kind);
        reads.set(kind.id, { kind, value });
        return value;
      },
      subscribe: reports.subscribe,
    },
  };
  try {
    const applies: boolean = panel.applies(noted);
    return {
      applies,
      note: applies ? (panel.note?.(noted) ?? null) : null,
      open: applies && (panel.open?.(noted) ?? false),
      error: null,
      reads: [...reads.values()],
    };
  } catch (error) {
    return {
      applies: true,
      note: null,
      open: false,
      error: messageOfInspectorError(error),
      reads: [...reads.values()],
    };
  }
}

/** What a panel says of its section. */
export interface IInspectorHeading {
  /** Whether the section is shown. */
  readonly applies: boolean;

  /** Text beside the title, or null. */
  readonly note: string | null;

  /** Whether the section is open until the person decides. */
  readonly open: boolean;

  /** Why the panel could not answer, or null. */
  readonly error: string | null;

  /** The reports it read. */
  readonly reads: readonly IInspectorHeading.IRead[];
}

/** What a heading keeps. */
export namespace IInspectorHeading {
  /** A kind of report and the value read. */
  export interface IRead {
    /** The kind. */
    readonly kind: IAutoMovieViewerInspectorReports.IKind<unknown>;

    /** The value read. */
    readonly value: unknown;
  }
}
