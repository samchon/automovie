import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionCamera,
} from "@automovie/interface";
import type {
  AutoMovieRenderInspectionCamera,
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import type * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import type { IInspectorStages } from "./IInspectorStages";
import type { IInspectorTransition } from "./IInspectorTransition";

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

  /**
   * What the pictures are drawn through.
   */
  stages: IInspectorStages;

  /**
   * A transition's held outgoing shot.
   */
  transition: IInspectorTransition;

  /** The camera for the shown picture and its inspection. */
  resolveView: typeof AutoMovieRenderInspectionCamera.resolveView;

  /** The camera for the transition layer held before the shown picture. */
  resolveHeldView: typeof AutoMovieRenderInspectionCamera.resolveView;

  /**
   * The inspection applied to the subject's scene.
   */
  inspection: IAutoMovieRenderInspectionHandle;

  /**
   * The request that inspection was applied from.
   */
  applied: IAutoMovieCapturePlanRequest;

  /** The placed mark reader for the inspection in force. */
  readMarks: IAutoMovieRenderDrawScene["marks"];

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
   * The record of the camera the last picture was drawn through.
   */
  viewed: IAutoMovieInspectionCamera | undefined;

  /**
   * The size of the host the renderer was last sized for.
   */
  size: IAutoMovieViewerInspectorSceneHost.ISize | undefined;

  /**
   * The size every picture is drawn with, computed once per change of `size`.
   */
  drawing: AutoMovieViewerDisplay.IDrawingSize | undefined;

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
