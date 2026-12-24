import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";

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
