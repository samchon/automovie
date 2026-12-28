import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionTrail,
  IAutoMovieMark,
} from "@automovie/interface";
import type {
  AutoMovieRenderDraw,
  AutoMovieRenderInspectionCamera,
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderInspectionHandle,
  IAutoMovieRenderPass,
} from "@automovie/render";
import type * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import type { IInspectorCell } from "./IInspectorCell";
import type { IInspectorStages } from "./IInspectorStages";

/**
 * What an inspector mount holds once its subject is ready: the subject and the
 * resources drawn with, the inspection in force, and the frame loop's state.
 */
export interface IInspectorLive {
  /**
   * The created subject.
   */
  instance: IAutoMovieRenderDrawScene;

  /**
   * The host's renderer.
   */
  renderer: IAutoMovieViewerInspectorSceneHost.IRenderer;

  /**
   * The host's renderer as a WebGL one, or null when it is not.
   */
  compositor: THREE.WebGLRenderer | null;
  /** Storage observed on the canvas of this mount. */
  allocations?: IAutoMovieViewerInspectorSceneHost.ICreated["allocations"];

  /** Where finished pictures are shown, or null for the renderer's own canvas. */
  page: IAutoMovieViewerInspectorSceneHost.IPage | null;

  /** The size of the page in device pixels, a new object when it is laid out. */
  sheet: AutoMovieViewerDisplay.IDrawingExtent | undefined;

  /** The size the page was opened with. */
  opened: AutoMovieViewerDisplay.IDrawingExtent | undefined;

  /** The pictures on the canvas, a row for each view. */
  cells: readonly IInspectorCell[];

  /** The views and passes `cells` were laid out for, as text. */
  asked: string | undefined;

  /** The last request identity laid out for `cells`. */
  askedRequest?: IAutoMovieCapturePlanRequest | undefined;

  /** Prepared pass table for `instance`, indexed once at mount. */
  passes?: ReadonlyMap<string, IAutoMovieRenderPass>;

  /** Fallback pass for `instance`, read once at mount. */
  defaultPass?: IAutoMovieRenderPass;

  /** Serialized inspection settings of `applied`, cached until `applied` changes. */
  appliedInspection?: string | undefined;

  /** How many pictures of the request the canvas has no room for. */
  missing: number;

  /**
   * What the pictures are drawn through.
   */
  stages: IInspectorStages;

  /** The cameras of each view of the request, by its index there. */
  readonly cameras: IInspectorViewCameras[];

  /**
   * The inspection applied to the subject's scene.
   */
  inspection: IAutoMovieRenderInspectionHandle;

  /** The pass that inspection is in, or undefined when none is in force. */
  inspected: string | undefined;

  /**
   * The request that inspection was applied from.
   */
  applied: IAutoMovieCapturePlanRequest;

  /** The placed mark reader for the inspection in force. */
  readMarks: IAutoMovieRenderDrawScene["marks"];

  /** Supplied marks of the current picture, shared by all passes and picks. */
  supplied?: readonly IAutoMovieMark[] | undefined;

  /**
   * The pending animation frame, if one is scheduled.
   */
  frame: number | undefined;

  /**
   * The previous frame's clock in milliseconds, before the first frame none.
   */
  lastMs: number | undefined;

  /**
   * The playhead snapshot last drawn.
   */
  drawn: AutoMovieViewerInspectorPlayhead.ISnapshot | undefined;

  /**
   * The record of the camera each view was last drawn through, by the view's
   * text, or undefined before a picture was drawn.
   */
  viewed: ReadonlyMap<string, IAutoMovieInspectionCamera> | undefined;

  /**
   * The size of the host the renderer was last sized for.
   */
  size: IAutoMovieViewerInspectorSceneHost.ISize | undefined;

  /**
   * The size every picture is shown with, computed once per change of `size` or
   * of the number of pictures.
   */
  drawing: AutoMovieViewerDisplay.IDrawingSize | undefined;

  /** The canvas drawn on, in device pixels. */
  raster: IInspectorRaster | undefined;

  /** Samples the subject's trails, keeping what neighbouring pictures share. */
  readonly sampleTrails: AutoMovieRenderDraw.ITrailSampler;

  /** The trails of the standing picture with their request, once sampled. */
  traced: IInspectorTraced | undefined;

  /**
   * Whether the next frame must redraw though the snapshot did not change.
   */
  dirty: boolean;

  /**
   * Whether a seek is pending, during which no other draw starts.
   */
  seeking: boolean;

  /**
   * Whether the inspection was restored for the subject's steps on its placed
   * scene and waits to be installed again.
   */
  lifted: boolean;

  /**
   * The request with a trail whose other settings are already painted, so its
   * trail can be sampled; none before one is.
   */
  ahead: IAutoMovieCapturePlanRequest | undefined;

  /**
   * The drawing error last reported, or null.
   */
  error: string | null;

  /**
   * Whether labels of a paused picture are on screen.
   */
  labelled: boolean;
}

/**
 * The cameras of one view. A resolver and a copy each update their camera in
 * place, so each purpose has its own.
 */
interface IInspectorViewCameras {
  /** For the shown picture and its inspection. */
  readonly shown: IInspectorViewCamera;

  /** For a transition layer held before the shown picture. */
  readonly held: IInspectorViewCamera;
}

/** What one purpose of a view is drawn through. */
interface IInspectorViewCamera {
  /** Turns the view into its camera. */
  readonly resolveView: typeof AutoMovieRenderInspectionCamera.resolveView;

  /** Stands in for the subject's delivery camera. */
  readonly copyCamera: ReturnType<
    typeof AutoMovieRenderInspectionCamera.createCopy
  >;
}

/** The canvas drawn on. */
interface IInspectorRaster extends AutoMovieViewerDisplay.IDrawingExtent {
  /** Pixels per side of a pixel of the picture that were asked for. */
  readonly asked: number;

  /** Pixels per side of a pixel of the picture that were given. */
  readonly side: number;
}

/** A request with a trail and the trails sampled for it. */
interface IInspectorTraced {
  /** The request. */
  readonly request: IAutoMovieCapturePlanRequest;

  /** Its trails at the picture's second. */
  readonly trails: readonly IAutoMovieInspectionTrail[];
}
