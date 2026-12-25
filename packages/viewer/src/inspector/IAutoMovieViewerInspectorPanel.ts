import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type { ComponentType } from "react";

import type { AutoMovieViewerInspector } from "./AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorReports } from "./IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "./IAutoMovieViewerInspectorScene";

/**
 * One section of the inspector's column. The inspector's own sections and a
 * host's are the same kind of thing: a host adds its own through `panels`.
 *
 * `applies`, `note` and `open` are asked again when a report they read
 * changes. A panel that throws is replaced by its error and the others stay.
 */
export interface IAutoMovieViewerInspectorPanel {
  /** Names the panel. Two panels with one id are refused. */
  readonly id: string;

  /** The section's heading. */
  readonly title: string;

  /**
   * Place in the column, the lowest first and equal ones by id. The own panels
   * are view 100, shade 200, marks 300, trails 400, selection 500, picks 600,
   * diagnostics 700 and request 800.
   */
  readonly order: number;

  /** Whether the section is shown now. */
  readonly applies: (
    context: IAutoMovieViewerInspectorPanel.IContext,
  ) => boolean;

  /** Text beside the heading, read while the section is closed too. */
  readonly note?: (context: IAutoMovieViewerInspectorPanel.IContext) => string;

  /**
   * Whether the section is open until the person opens or closes it; closed by
   * default.
   */
  readonly open?: (context: IAutoMovieViewerInspectorPanel.IContext) => boolean;

  /**
   * The section's content. It is drawn again when the context changes; a report
   * reaches it through `AutoMovieViewerInspector.useReport`, which draws it
   * again for that kind alone.
   */
  readonly Component: ComponentType<{
    readonly context: IAutoMovieViewerInspectorPanel.IContext;
  }>;
}

/** What a panel works with. */
export namespace IAutoMovieViewerInspectorPanel {
  /** The inspector's state, which also is what its commands run on. */
  export interface IContext extends AutoMovieViewerInspector.ICommandContext {
    /** The request in force. */
    readonly request: IAutoMovieCapturePlanRequest;

    /** Index of the request's view that the View panel and the commands change. */
    readonly view: number;

    /** Let them change another of the request's views. */
    readonly chooseView: (index: number) => void;

    /** What is known of the subject, or null before it is ready. */
    readonly facts: IAutoMovieViewerInspectorScene.IFacts | null;

    /** The subject's newest reports. */
    readonly reports: IAutoMovieViewerInspectorReports;

    /** The inspector's commands and the host's. */
    readonly commands: readonly AutoMovieViewerInspector.ICommand[];

    /** The ways to write the page's capture command. */
    readonly captureOffers: readonly AutoMovieViewerInspector.ICaptureCommandOffer[];

    /** Whether the witnesses of findings are drawn. */
    readonly witnesses: boolean;

    /** Draw or hide the witnesses. */
    readonly showWitnesses: (show: boolean) => void;

    /** Whether a paused picture is drawn with the samples of the delivery. */
    readonly refines: boolean;

    /** Draw a paused picture with the samples of the delivery, or with one. */
    readonly refine: (on: boolean) => void;
  }
}
