import type {
  IAutoMovieBuildup,
  IAutoMovieCaptureInstant,
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieConstraintError,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieFilmSound,
  IAutoMovieFont,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionRequest,
  IAutoMovieMark,
  IAutoMovieMixFilmSound,
  IAutoMoviePlaybackEvent,
  IAutoMoviePlaybackTimeline,
  IAutoMovieProductionReader,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderCostLimit } from "../renderBudgetPreflight/IAutoMovieRenderCostLimit";
import type { IAutoMovieRenderPickDescriber } from "../scene/inspection/IAutoMovieRenderPickDescriber";
import type { IAutoMovieRenderPass } from "../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderDrawView } from "./IAutoMovieRenderDrawView";
import type { IAutoMovieRenderMotionTrailSource } from "./IAutoMovieRenderMotionTrailSource";

/**
 * A subject made ready to draw: its scene, its delivery camera, its clock and
 * raster, and how to put it at a second.
 *
 * The draw function holds one for the life of the page. Before every picture it
 * places the subject by `seek`, or by `seekShot` for a transition's outgoing
 * shot, and waits for it, then asks `marks` for the same second, applies the
 * cell's inspection to `scene`, and draws through the camera the cell's view
 * resolves to. A production's film and a motion case both fit it; nothing in it
 * names what kind of subject it is.
 *
 * Every reader, `marks`, `views`, `optics`, `shading`, `inspectPlaced`,
 * `placedSteps` and `beforeDraw`, describes the subject as last placed, by `seek` or `seekShot`,
 * and is asked right after that placement; its `seconds` is the output second
 * drawn. After `seekShot` it describes the placed shot at its own shot-local
 * time, so a transition's outgoing tail takes its own exposure, white balance,
 * focus and feeds, not the live entry's.
 *
 * @template TRenderer The renderer `beforeDraw` receives: the one the picture
 *   is drawn with, the page's `THREE.WebGLRenderer` unless a caller draws with
 *   another. A consumer that never calls `beforeDraw` takes
 *   `IAutoMovieRenderDrawScene<never>`, which a scene for any renderer
 *   satisfies.
 */
export interface IAutoMovieRenderDrawScene<TRenderer = THREE.WebGLRenderer> {
  /** The scene drawn, owned by the subject until `dispose`. */
  scene: THREE.Scene;

  /**
   * Delivery camera used by `film`; other views borrow its clips and its field
   * of view, or its height in metres when it is parallel.
   *
   * A picture gives a perspective or orthographic camera its aspect. A camera
   * of another kind keeps its projection, whatever the picture's shape.
   */
  camera: THREE.Camera;

  /** Running time in seconds. */
  durationSeconds: number;

  /** Frames per second of the subject's own grid. */
  fps: number;

  /** Width in pixels of every picture drawn of the subject. */
  width: number;

  /** Height in pixels of every picture drawn of the subject. */
  height: number;

  /** Optional source intent for auditing the delivered file. */
  delivery?: IAutoMovieDeliveryContentAudit.IIntent;

  /** Supply authored sound for the delivered soundtrack. */
  sound?: IAutoMovieFilmSound;

  /**
   * Lower the events the subject's shots realize onto its frame grid, mixed
   * with `sound`, or alone without it; the description reads it once.
   */
  soundEvents?: () => IAutoMovieMixFilmSound.IEvents;

  /** Prepare the film's placed sounds and return findings with the admitted events. */
  prepareSoundEvents?: () => IAutoMovieMixFilmSound.IEventPreparation;

  /** Supply the sequence entries on the output clock for delivery records. */
  cut?: IAutoMoviePlaybackTimeline;

  /** Borrow the production for this mount. Its owner closes it after disposal. */
  production?: IAutoMovieProductionReader;

  /** Named review cameras place in world metres after the subject is placed. */
  views?: Readonly<
    Record<string, (seconds: number) => IAutoMovieRenderDrawView>
  >;

  /**
   * Draw the scene only as composed: through `camera` and `views`, with nothing
   * left out, cut away or shown through what covers it.
   *
   * A capture, a preview, the draw page and the inspector then refuse every other
   * view, and `parts`, `hide`, `surface`, `section`, `xray`, `sweep` and `stages`,
   * before a picture is drawn. Passes, marks, labels and colours stay. Omission
   * allows every view and selection.
   */
  asComposed?: boolean;

  /**
   * The font of the labels, legends and captions stamped on its captures, decoded
   * by `AutoMovieExchange` or `AutoMovieRenderTypography.decodeFontSources`.
   *
   * No font is shipped. Omission stamps ASCII from a built-in set of dots, and a
   * capture names each letter that its font lacks.
   */
  labelFont?: IAutoMovieFont;

  /** Named times included in captions and capture records. */
  instants?: readonly IAutoMovieCaptureInstant[];

  /**
   * Supply the subject's events of any kind on its clock, in any order. The
   * inspector marks each on its time slider.
   */
  events?: readonly IAutoMovieRenderDrawScene.IEvent[];

  /**
   * Supply one record for each play of a staged event.
   *
   * Capture uses the event id and sequence entry to resolve the output second.
   */
  playedCues?: readonly IAutoMoviePlaybackEvent[];

  /**
   * Supply build-up stages with part patterns matching drawn objects.
   *
   * Capture plans one cell per stage when requested.
   */
  buildup?: IAutoMovieBuildup;

  /**
   * Declare kinds even when their marks are absent at the current second.
   *
   * `marks` supplies geometry, styles and any additional kinds.
   */
  markKinds?: readonly string[];

  /**
   * Reference images loaded and disposed by the subject.
   *
   * An underlay request can place one on the stage floor.
   */
  references?: Readonly<Record<string, THREE.Texture>>;

  /**
   * Passes of the subject's own beside the built-in ones, such as a picture of
   * each part's speed.
   *
   * A request, the inspector and a capture name one as they name `depth`, with
   * the settings it declares.
   */
  passes?: readonly IAutoMovieRenderPass[];

  /**
   * The most each picture of the subject may take: `drawCalls`, `triangles`,
   * `lines`, `points`, `drawTime`, `gpuTime`, `textures`, `textureBytes` or
   * `geometryBytes`.
   *
   * With at least one limit the capture and the inspector measure each picture
   * they draw, over all its passes, and list what is over with the objects that
   * took most of it. Without any, nothing is measured. The inspector leaves the
   * GPU's time and the memory to a capture.
   */
  costLimits?: readonly IAutoMovieRenderCostLimit[];

  /**
   * What the owners of the subject's objects tell of a picked point beside its
   * node, copy, bone and material, such as the wheel of a car or the panel of a
   * coat. The inspector and a capture's record carry it with the hit.
   */
  pickDescribers?: readonly IAutoMovieRenderPickDescriber[];

  /** Supply marks for the last placed second. */
  marks?: (seconds: number) => readonly IAutoMovieMark[];

  /**
   * Bind the mark reader to requested kinds.
   *
   * Declared kinds may be skipped when unselected. Keep undeclared kinds for
   * colour admission. A subject's description is read before anything is placed,
   * so it asks for the undeclared kinds only. Report selection failures when
   * binding and sample failures while reading that sample.
   */
  prepareMarks?: (
    asks: (kind: string) => boolean,
    report?: IAutoMovieRenderDrawScene.MarkReporter,
  ) => NonNullable<IAutoMovieRenderDrawScene["marks"]>;

  /**
   * What the owners of the subject's motions, checks and declarations read of
   * its objects along a trail.
   *
   * Read once per object and second. With no trail paths, skip these reads. A
   * line to draw beside the trail, such as an authored route, is a mark.
   */
  motionTrails?: IAutoMovieRenderMotionTrailSource;

  /**
   * Values an inspector shows beside the picture, such as the pressure in a
   * boiler. The page that mounts the subject supplies the panel that reads each.
   */
  reports?: readonly IAutoMovieRenderDrawScene.IReport[];

  /** Split trails at shot-local breaks in the subject's sequence. */
  trailDiscontinuities?: IAutoMovieClassifyPlaybackBoundary.IProps["discontinuities"];

  /**
   * Supply the placed shot's camera response for beauty and graphics.
   *
   * Read immediately after seek. Omission uses the renderer's default curve.
   * Refuse out-of-range fields at the sampled second.
   */
  optics?: (seconds: number) => IAutoMovieFilmOptics;

  /**
   * Supply indirect shading for beauty draws and their sub-frame samples.
   *
   * Require optics at the same second. Omission leaves scene lighting.
   */
  shading?: (seconds: number) => IAutoMovieFilmShading;

  /** Resolve lazy performance sources and, for offscreen draws, full verdicts. */
  prepareInspection?: (mode: "preflight" | "draw") => void;

  /**
   * Observe the settled scene before inspection changes it.
   *
   * Read synchronously after the shown shot is ready.
   */
  inspectPlaced?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => IAutoMovieInspectionDiagnostics;

  /**
   * Run any number of further steps on the settled scene, in this order.
   *
   * The host runs them between `inspectPlaced` and `beforeDraw`, observations
   * before drawing work, and lifts an inspection that would disturb one. A gear
   * train can measure its gaps in one step and a mirror draw itself in another.
   */
  placedSteps?: readonly IAutoMovieRenderDrawScene.IPlacedStep<TRenderer>[];

  /**
   * Run host-renderer work after placing each frame, layer or sub-frame sample.
   *
   * Run against original materials before applying the pass. The host puts its
   * own render target, viewport and scissor back afterwards.
   */
  beforeDraw?: (renderer: TRenderer, seconds: number) => void;

  /**
   * How far each actor that `sound.speakers` binds stands in its open sound as last
   * placed, as `IAutoMovieDrawnPass.voices`. A delivery measures lip-sync by it.
   */
  voices?: () => readonly (number | null)[];

  /**
   * Place the delivery camera and every object at the requested second.
   *
   * Resolve when the updated scene and textures are ready. Inspection then
   * binds against the replacement objects.
   */
  seek(seconds: number): Promise<void>;

  /**
   * Place the shot and camera on the shot clock and resolve when ready.
   *
   * Allow samples in the shot handles, clamped beyond the source bounds. Transitions require this path and place
   * the shown shot last.
   */
  seekShot?(shot: string, time: number, seconds: number): Promise<void>;

  /**
   * Match an awaited `seek` without asynchronous work.
   *
   * Inspection uses this to sample motion and restore the drawn second.
   */
  place?(seconds: number): void;

  /** Release the scene's resources when the page is done with it. */
  dispose(): void;
}

/** Types shared by the draw and review hosts of a placed subject. */
export namespace IAutoMovieRenderDrawScene {
  /** A mark constraint or a service's original diagnostic rows in reading order. */
  export type MarkFinding = IAutoMovieConstraintError | Pick<
    IAutoMovieInspectionDiagnostics, "findings" | "coverage"
  >;

  /** Report constraints and optionally the service diagnostics of this read. */
  export type MarkReporter = (
    findings: readonly IAutoMovieConstraintError[],
    diagnostics?: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">,
  ) => void;

  /** An instant of the subject worth going to, whatever happens at it. */
  export interface IEvent {
    /** The event's id as its declaration gives it. */
    readonly id: string;

    /** Seconds on the subject's own clock. */
    readonly seconds: number;

    /** Where the event is declared, such as `<entry id>/<shot id>` in a film. */
    readonly source?: string;

    /** What a reader sees: the declaration's label, or its id without one. */
    readonly label: string;
  }

  /** One piece of work on the scene as placed, before an inspection changes it. */
  export type IPlacedStep<TRenderer = THREE.WebGLRenderer> =
    | IObserveStep
    | IPrepareStep<TRenderer>;

  /** What every step on a placed scene states. */
  export interface IPlacedStepIdentity {
    /** The step's name, which no other step of the subject has. */
    readonly id: string;

    /**
     * Effects of an inspection that would make the step read something else
     * than the placed scene, as bits of `AutoMovieRenderInspectionEffect`. Its
     * `SURFACES` suit a measurement and its `APPEARANCE` a picture.
     */
    readonly disturbedBy: number;
  }

  /** A step that reads the placed scene and reports what it found. */
  export interface IObserveStep extends IPlacedStepIdentity {
    /** Discriminates an observation. */
    readonly phase: "observe";

    /**
     * Read the sample and return its findings and coverage, or undefined for
     * nothing to report. Leave the scene as it was.
     */
    readonly run: (
      sample: IPlacedSample,
    ) => IAutoMovieInspectionDiagnostics | undefined;
  }

  /** A step that draws into targets of its own, such as a mirror or a screen. */
  export interface IPrepareStep<
    TRenderer = THREE.WebGLRenderer,
  > extends IPlacedStepIdentity {
    /** Discriminates drawing work. */
    readonly phase: "prepare";

    /**
     * Draw with the host's renderer at the output second. The host puts the
     * render target, viewport and scissor back. A host without a renderer
     * leaves the step out and says so.
     */
    readonly run: (renderer: TRenderer, seconds: number) => void;
  }

  /**
   * The part of a renderer that is put back after a `prepare` step. A double
   * without viewports has only its target put back.
   */
  export interface IStepRenderer
    extends Partial<
      Pick<
        THREE.WebGLRenderer,
        | "getActiveCubeFace"
        | "getActiveMipmapLevel"
        | "getViewport"
        | "setViewport"
        | "getScissor"
        | "setScissor"
        | "getScissorTest"
        | "setScissorTest"
      >
    > {
    /** The target drawn into now; null is the canvas. */
    getRenderTarget(): THREE.WebGLRenderTarget | null;

    /** Draw into a target, or the canvas when null. */
    setRenderTarget(
      target: THREE.WebGLRenderTarget | null,
      face?: number,
      level?: number,
    ): void;
  }

  /** One value of the subject for every picture. */
  export interface IReport {
    /** Names the value among the subject's own, such as `boiler.pressure`. */
    readonly id: string;

    /**
     * The value at the second last placed, or undefined when there is none. The
     * output second is given, as to the scene's other readers.
     */
    readonly read: (seconds: number) => unknown;
  }

  /**
   * The same settled delivery scene for any host, before the view or overlays
   * select what the audience sees.
   */
  export interface IPlacedSample {
    /** Film time with an exact delivery frame when available. */
    readonly time: IAutoMovieInspectionDiagnostics.ITime;

    /** Source time window represented by this diagnostic review frame. */
    readonly witnessWindow?: IAutoMovieInspectionDiagnostics.IInterval;

    /** The subject's settled world scene. Borrowed for this sample. */
    readonly scene: THREE.Scene;

    /** The delivery camera and its projection at the subject's raster. */
    readonly camera: THREE.Camera;

    /** Delivery raster width in pixels before supersampling. */
    readonly width: number;

    /** Delivery raster height in pixels before supersampling. */
    readonly height: number;

    /** Which host placed this scene. The Viewer samples actual painted frames. */
    readonly mode: "viewer" | "capture" | "delivery";

    /** Which drawn parts the request tests against each other, absent where it leaves that to the mode. */
    readonly collisions?: IAutoMovieInspectionRequest["collisions"];

    /**
     * The subject's synchronous placement, when it offers one and this sample
     * was placed by `seek`; absent for a shot placed by `seekShot`, whose clock
     * it cannot reach. A caller that places another second must place this
     * sample's second again before returning.
     */
    readonly place?: (seconds: number) => void;

    /**
     * Scratch render access for the offscreen capture and delivery audits,
     * absent in the Viewer. Restore renderer and scene state before returning.
     */
    readonly auditRaster?: IPlacedSampleAuditRaster;
  }

  /** The auditRaster object of {@link IPlacedSample}. */
  export type IPlacedSampleAuditRaster = {
    /** The renderer used for the actual offscreen delivery. */
    readonly renderer: THREE.WebGLRenderer;

    /** Native samples along each side of an output pixel. */
    readonly factor: number;
  };
}
