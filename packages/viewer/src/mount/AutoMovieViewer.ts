import * as THREE from "three";

import { AutoMovieViewerDisplay } from "../display/AutoMovieViewerDisplay";
import { mountViewer } from "../internal/display/mountViewer";
import { releaseViewer } from "../internal/display/releaseViewer";

/** Mount a browser viewer and release its render loop. */
export namespace AutoMovieViewer {
  /**
   * Handle for a mounted viewer.
   *
   * Call `stop()` to release the renderer and any dissolve GPU state.
   */
  export interface IHandle {
    /**
     * Use this renderer for explicit host draws.
     */
    renderer: THREE.WebGLRenderer;

    /**
     * Publish immediately after an explicit host draw.
     *
     * Supply its actual playback time, or omit it to keep the completed clock
     * for a guide redraw.
     */
    completeFrame: (elapsedSeconds?: number) => void;

    /**
     * Stop the loop and attempt all owned GPU cleanup. Cleanup failures propagate.
     */
    stop: () => void;
  }

  /** Graphics context and frame producer settings for a mount. */
  export interface IMountOptions {
    /**
     * Creation-time multisampling, true by default.
     *
     * Disable it to avoid segment-edge blending in fixed captures.
     */
    antialias?: boolean;

    /**
     * Defaults to the device pixel ratio. Capture hosts pin it for fixed output.
     */
    pixelRatio?: number;

    /**
     * Hear the size the picture is drawn with, first before the first frame
     * and then on each change. Its `wanted` is set when the graphics device
     * gives fewer pixels than asked for; throw to refuse that.
     */
    onSize?: (size: AutoMovieViewerDisplay.IDrawingSize) => void;

    /**
     * Creation-time buffer preservation for readback, false by default.
     */
    preserveDrawingBuffer?: boolean;

    /**
     * Supply the original producer's completed scene, camera and pass.
     */
    completedFrame?: () =>
      | Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">
      | undefined;

    /**
     * Redraw synchronously through the original producer and throw on refusal.
     *
     * Restore supplies the saved production time. Ordinary redraw supplies the
     * last completed time. Call `completeFrame` or expose a new completed record.
     */
    redrawCompleted?: (elapsedSeconds: number) => void;

    /**
     * Pause the producer clock and audio for the outermost freeze.
     *
     * Nested freezes share the pause. Return synchronous cleanup that resumes
     * on the last normal release and retires on mount stop. Explicit redraws
     * can still complete while frozen. Roll back a failed pause before throwing.
     */
    freezeCompleted?: () => (resume: boolean) => void;
  }
  /**
   * Select who draws the frame.
   *
   * Return true after an explicit draw, or false or undefined for a default draw.
   */
  export type FrameOutcome = boolean | undefined;

  /** Complete a frame synchronously at the supplied playback second. */
  export type FrameProducer = (elapsedSeconds: number) => FrameOutcome;

  /**
   * Mount a render loop with one producer call per animation frame.
   */
  export function mount(
    canvas: HTMLCanvasElement,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    onFrame: AutoMovieViewer.FrameProducer,
    options?: AutoMovieViewer.IMountOptions,
  ): AutoMovieViewer.IHandle {
    return mountViewer(canvas, scene, camera, onFrame, options);
  }

  /**
   * Stop the loop before releasing scene shadows and the renderer.
   *
   * The caller owns geometry and materials.
   */
  export function release(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    stopLoop: () => void,
  ): void {
    return releaseViewer(renderer, scene, stopLoop);
  }
}
