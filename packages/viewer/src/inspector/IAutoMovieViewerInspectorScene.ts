import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionDroppedLabel,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPass,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionTrail,
} from "@automovie/interface";
import type {
  AutoMovieRenderPicture,
  IAutoMovieRenderApplyInspectionProps,
  IAutoMovieRenderDrawScene,
} from "@automovie/render";

import type { AutoMovieViewerDisplay } from "../display/AutoMovieViewerDisplay";

/** Control a subject mounted on the inspector canvas. */
export interface IAutoMovieViewerInspectorScene {
  /**
   * Schedule the new request for the next frame once the instance is ready.
   *
   * Reapply changed inspection settings and seek when the first second
   * changes. Keep the previous drawing on refusal and report its reason.
   * Applying the same request object again has no effect.
   */
  apply(request: IAutoMovieCapturePlanRequest): void;

  /**
   * Show or hide witness cubes on the next frame.
   *
   * Checks, reports and console incidents continue in either state.
   */
  overlay(show: boolean): void;

  /**
   * Draw a paused picture with the samples the delivery has, on at first, or
   * leave the picture of one sample standing, as on a small device.
   */
  refine(on: boolean): void;

  /**
   * Turn the subject's sound on or off, off at first.
   *
   * The soundtrack is mixed when it is first turned on, and playback then
   * follows it. The report's `sound` tells when it is ready and why it failed.
   */
  sound(on: boolean): void;

  /**
   * Write the camera a view was last drawn through as a fixed view that draws
   * the same picture.
   *
   * @param view The text of one of the request's views, the first one drawn by
   *   default.
   */
  holdView(view?: string): IAutoMovieViewerInspectorScene.IViewResult;

  /**
   * Write the fixed view that frames what the inspection leaves drawn, seen
   * from the direction a view was last drawn from.
   *
   * @param view The text of one of the request's views, the first one drawn by
   *   default.
   */
  frameView(view?: string): IAutoMovieViewerInspectorScene.IViewResult;

  /**
   * End the mount once.
   *
   * Cancel the pending frame, restore inspection and dispose the renderer.
   * Dispose the instance on arrival if it is still loading.
   */
  dispose(): void;
}

/** The console incidents a scene reports. */
export namespace IAutoMovieViewerInspectorScene {
  /**
   * What joined the samples of a reported span: `frames` for checks at
   * consecutive output frames, `playback` for painted samples of one
   * uninterrupted playback, whose unpainted film in between was not checked.
   */
  export type EpisodeBasis = "frames" | "playback";

  /**
   * One console incident: a confirmed error's first visit, or a closed span of
   * its observations.
   */
  export type IIncident = IFirstIncident | IEpisodeIncident;

  /** A confirmed error's first visit since the mount began. */
  export interface IFirstIncident {
    /** Discriminates a first visit. */
    kind: "first";

    /** The finding and the time it was observed at. */
    observation: IAutoMovieInspectionDiagnostics.IObservation;
  }

  /**
   * A closed span of one finding's observations, reported only when it joins
   * more than one sample and includes a new observation.
   */
  export interface IEpisodeIncident {
    /** Discriminates a closed span. */
    kind: "episode";

    /** What joined the span's samples. */
    basis: EpisodeBasis;

    /** The span's first, worst and last observations and its sample count. */
    episode: IAutoMovieInspectionDiagnostics.IEpisode;

    /**
     * The time of the span's first sample, which can differ from the first
     * observation's witness time.
     */
    firstSample: IAutoMovieInspectionDiagnostics.ITime;
  }

  /** A view text, or why there is none. */
  export type IViewResult =
    | {
        /** Discriminates a written view. */
        success: true;

        /** Text of a fixed view. */
        view: string;
      }
    | {
        /** Discriminates a refusal. */
        success: false;

        /** Why no view was written. */
        reason: string;
      };

  /**
   * One view a person can choose: the film camera, a camera of the scene, a
   * viewpoint fitted to what is drawn, or a camera typed by coordinates.
   */
  export type IViewOption =
    | {
        /** The delivery camera. */
        kind: "film";
      }
    | {
        /** A camera by coordinates. */
        kind: "fixed";
      }
    | {
        /** A camera of the subject. */
        kind: "scene";

        /** The camera's name, which a viewpoint may have too. */
        name: string;
      }
    | {
        /** A viewpoint fitted to what is drawn. */
        kind: "viewpoint";

        /** The viewpoint's name. */
        name: string;
      };

  /** Subject facts after its first draw. */
  export interface IFacts {
    /** Drawn objects in scene order, followed by the supplied marks. */
    paths: string[];

    /** Marks and their styles on the first draw. */
    marks: NonNullable<IAutoMovieRenderApplyInspectionProps["marks"]>;

    /** Declared kinds, including those absent from the first draw. */
    markKinds?: IAutoMovieRenderApplyInspectionProps["markKinds"];

    /** Every pass the subject can be drawn in, the built-in ones first. */
    passes: readonly IAutoMovieInspectionPass[];

    /** Subject view names followed by named viewpoints for fitted views. */
    views: string[];

    /**
     * The colours a path has before any inspection, or null for a path that
     * leads to no surface and no mark. A path that only leads to others has the
     * colours beneath it.
     */
    colorsOf: (path: string) => IPathColors | null;

    /** Every view to choose from, each with its kind. */
    viewOptions: readonly IViewOption[];

    /** The subject's events of every kind on its clock, by second and then id. */
    events: readonly IAutoMovieRenderDrawScene.IEvent[];

    /** Width in pixels of a still of the subject. */
    width: number;

    /** Height in pixels of a still of the subject. */
    height: number;

    /** The subject's duration in seconds. */
    durationSeconds: number;

    /** Frame rate of the time slider's grid. */
    fps: number;

    /** Whether the subject has sound to play. */
    sound: boolean;
  }

  /** The colours the surfaces at a path have by themselves, before light. */
  export interface IPathColors {
    /**
     * sRGB hex colours in scene order, each once. A surface whose shader
     * computes its colour adds none.
     */
    readonly colors: readonly number[];

    /**
     * Whether a texture that could not be read changes one of them; a texture
     * that could is part of its colour by its mean.
     */
    readonly textured: boolean;
  }

  /** One value the subject reports of itself for a painted picture. */
  export interface IValue {
    /** The name the subject gave it. */
    readonly id: string;

    /** The second of the picture. */
    readonly seconds: number;

    /** The value, or undefined when there is none at the second. */
    readonly value: unknown;
  }

  /** What the sound of a mounted subject does. */
  export interface ISoundState {
    /** `preparing` while the soundtrack is mixed. */
    readonly status: "off" | "preparing" | "on";

    /** Why the sound failed or what it leaves out, or null. */
    readonly message: string | null;
  }

  /** Where the pictures of a request lie on the canvas. */
  export interface IPictures {
    /** One for each view and pass, a row for each view. */
    readonly pictures: readonly IPicture[];

    /**
     * How many more pictures the request asks for than the host has room for. A
     * host that shows its renderer's own canvas has room for one.
     */
    readonly missing: number;
  }

  /** One picture of the canvas, in CSS pixels from its upper left corner. */
  export interface IPicture {
    /** The view's text. */
    readonly view: string;

    /** Id of the pass. */
    readonly pass: string;

    /** Pixels from the canvas's left edge. */
    readonly left: number;

    /** Pixels from the canvas's top edge. */
    readonly top: number;

    /** Width of the picture. */
    readonly width: number;

    /** Height of the picture, without a caption. */
    readonly height: number;

    /** Why it could not be drawn while others were, or null. */
    readonly error: string | null;

    /**
     * Paths of the drawn bodies that the pass has no picture of, such as a horse
     * among the keypoints of people. Absent when there are none.
     */
    readonly undrawn?: readonly string[];
  }

  /** With how many samples a picture is drawn. */
  export interface IPrecision {
    /**
     * `delivery` for a picture drawn as the delivery draws it, `drawing` while
     * the samples of one are drawn and the picture before it still stands, and
     * `preview` for one sample of each pixel and one moment, as while playing.
     */
    readonly status: "preview" | "drawing" | "delivery";

    /** Pixels drawn per side of a pixel shown, and how many were asked for. */
    readonly side: { readonly drawn: number; readonly asked: number };

    /**
     * How many moments of the shutter and points of the lens are drawn, of how
     * many; null when none are being drawn.
     */
    readonly moments: { readonly drawn: number; readonly of: number } | null;
  }

  /** The labels of the paused pictures, placed for the canvas as laid out. */
  export interface ILabels {
    /** Each kept label with the box it is painted in. */
    labels: ILabel[];

    /**
     * How many asked labels were dropped because they would overlap a kept one,
     * lie behind the camera or fall outside the picture or its depth.
     */
    dropped: number;

    /** Each requested label omitted from this picture, with its reason. */
    droppedLabels: readonly IAutoMovieInspectionDroppedLabel[];
  }

  /** One kept label and the paint box it was placed at. */
  export interface ILabel {
    /** The labelled path. */
    path: string;

    /** The text shown. */
    text: string;

    /** CSS pixels from the canvas's left edge. */
    left: number;

    /** CSS pixels from the canvas's top edge. */
    top: number;

    /** Width of the admitted paint box in CSS pixels. */
    width: number;

    /**
     * Height of the admitted paint box in CSS pixels, which the overlap was
     * decided for.
     */
    height: number;

    /** Where the text itself lies in the box, in CSS pixels of the canvas. */
    glyphs: AutoMovieRenderPicture.IGlyphArea;
  }

  /** Reports from the mounted inspector scene. */
  export interface IReport {
    /** The instance is ready and drawn once. */
    ready(facts: IFacts): void;

    /**
     * Hear the second of each frame once its pictures are shown. A standing
     * picture that is drawn again as delivered is the same frame.
     */
    frame?(seconds: number): void;

    /** Report after applying a request and after each paused draw. */
    legend(entries: IAutoMovieInspectionLegendEntry[]): void;

    /** Report labels after each paused draw and clear them on playback. */
    labels(placed: ILabels): void;

    /** Report a draw failure and clear it on the next successful draw. */
    error(
      message: string | null,
      findings?: readonly IAutoMovieCaptureAdmissionError[],
    ): void;

    /**
     * Findings and coverage of a painted production sample when the subject
     * provides diagnostics.
     */
    diagnostics?(packet: IAutoMovieInspectionDiagnostics): void;

    /** Report trails for the drawn selection. An empty list clears them. */
    motionTrails?(
      trails: readonly IAutoMovieInspectionTrail[],
      seconds: number,
    ): void;

    /**
     * Hear whether a paused picture still waits for its trails, whose samples
     * need the subject at other seconds.
     */
    sampling?(active: boolean): void;

    /**
     * Report picks in request order after each paused draw, every point through
     * the first view of `views`, then through the next.
     *
     * An empty list clears the picks on playback or when no point is requested.
     * `pixels` holds, for each hit of each pick, the metres that one pixel of
     * the picture spans at the hit, which no place under the point is known
     * better than.
     */
    picks?(
      picks: readonly IAutoMovieInspectionPick[],
      seconds: number,
      views: readonly string[],
      pixels: readonly (readonly number[])[],
    ): void;

    /**
     * Hear where the pictures of the request lie before they are first drawn,
     * and on each change, as when one cannot be drawn.
     */
    pictures?(state: IPictures): void;

    /**
     * Hear the size the picture is drawn with before it is first drawn, and on
     * each change.
     */
    drawing?(size: AutoMovieViewerDisplay.IDrawingSize): void;

    /** Hear on each change with how many samples the picture is drawn. */
    precision?(state: IPrecision): void;

    /**
     * Hear on each change which shot a picture inside a transition shows alone,
     * because its pass or its request does not mix the shots; null for a
     * picture that shows what the film shows.
     */
    alone?(shot: string | null): void;

    /**
     * Hear on each change which of the subject's drawing steps the picture
     * lacks, because the inspector has no WebGL renderer to run them with.
     */
    unprepared?(steps: readonly string[]): void;

    /** Hear each change of the subject's sound. */
    sound?(state: ISoundState): void;

    /** Hear each value of the draw scene's `reports` after a painted picture. */
    value?(entry: IValue): void;

    /**
     * Console evidence from the current mount's confirmed diagnostic
     * observations. This is a stream of reports. Revising the latest sample
     * can close the same visit again with a corrected span. The diagnostics
     * panel shows the latest span for that visit.
     */
    diagnosticIncident?(entry: IIncident): void;

    /**
     * The scene refused a request; `request` is the one it still draws and
     * `message` why.
     */
    refused(
      request: IAutoMovieCapturePlanRequest,
      message: string,
      findings?: readonly IAutoMovieCaptureAdmissionError[],
    ): void;
  }
}
