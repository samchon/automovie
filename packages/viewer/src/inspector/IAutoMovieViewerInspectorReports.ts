import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionTrail,
  IAutoMoviePlayback,
} from "@automovie/interface";

import type { AutoMovieViewerDisplay } from "../display/AutoMovieViewerDisplay";
import type { IAutoMovieViewerInspectorScene } from "./IAutoMovieViewerInspectorScene";

/** The newest report of each kind the shown subject has given. */
export interface IAutoMovieViewerInspectorReports {
  /** The newest report of a kind, or its initial value before the first. */
  read<T>(kind: IAutoMovieViewerInspectorReports.IKind<T>): T;

  /**
   * Call a listener after each new report of one kind until the returned
   * function is called.
   */
  subscribe(
    kind: Pick<IAutoMovieViewerInspectorReports.IKind<unknown>, "id">,
    listener: () => void,
  ): () => void;
}

/** The kinds of report. */
export namespace IAutoMovieViewerInspectorReports {
  /**
   * One kind of report. A subject's own kind has the id the draw scene names in
   * its `reports`, and the page that reads it states its type here.
   */
  export interface IKind<T> {
    /** Names the kind. The inspector's own ids begin with `automovie.`. */
    readonly id: string;

    /** What is read before the first report and after the subject is gone. */
    readonly initial: T;
  }

  /** The kinds every mounted subject reports. */
  export interface IOwn {
    /** What is known of the subject, or null before it is ready. */
    readonly facts: IKind<IAutoMovieViewerInspectorScene.IFacts | null>;

    /** The last frame shown, or null before the first. */
    readonly frame: IKind<IAutoMoviePlayback.IFrame | null>;

    /** The legend of the picture. */
    readonly legend: IKind<readonly IAutoMovieInspectionLegendEntry[]>;

    /** The labels of a paused picture. */
    readonly labels: IKind<IAutoMovieViewerInspectorScene.ILabels>;

    /** The motion trails of the drawn selection, or null without one. */
    readonly trails: IKind<ITrails | null>;

    /** Whether a paused picture still waits for its trails. */
    readonly sampling: IKind<boolean>;

    /** Where the pictures of the request lie on the canvas. */
    readonly pictures: IKind<IAutoMovieViewerInspectorScene.IPictures>;

    /**
     * The picks of the paused pictures: every point in the request's order
     * through the first of `pickedViews`, then through the next.
     */
    readonly picks: IKind<readonly IAutoMovieInspectionPick[]>;

    /** The texts of the views the points were picked through. */
    readonly pickedViews: IKind<readonly string[]>;

    /** Metres one pixel of the picture spans at each hit of each of `picks`. */
    readonly pickedPixels: IKind<readonly (readonly number[])[]>;

    /** The size the picture is drawn with, or null before the first. */
    readonly drawing: IKind<AutoMovieViewerDisplay.IDrawingSize | null>;

    /** With how many samples it is drawn, or null before the first. */
    readonly precision: IKind<IAutoMovieViewerInspectorScene.IPrecision | null>;

    /**
     * The shot that stands for the whole transition in a picture that does not
     * mix its shots, or null.
     */
    readonly alone: IKind<string | null>;

    /** The subject's drawing steps the picture lacks for want of a renderer. */
    readonly unprepared: IKind<readonly string[]>;

    /** What the sound does. */
    readonly sound: IKind<IAutoMovieViewerInspectorScene.ISoundState>;

    /** Why the picture could not be drawn, or null. */
    readonly error: IKind<string | null>;

    /** The findings and coverage of the newest painted sample. */
    readonly diagnostics: IKind<IAutoMovieInspectionDiagnostics | null>;

    /** Every confirmed error in the order reported. */
    readonly incidents: IKind<
      readonly IAutoMovieViewerInspectorScene.IIncident[]
    >;
  }

  /** Motion trails and the second of the picture they were drawn in. */
  export interface ITrails {
    /** One trail for each selected object that has motion samples. */
    readonly trails: readonly IAutoMovieInspectionTrail[];

    /** The second of the picture. */
    readonly seconds: number;
  }
}
