import type { IAutoMovieCompilerFilm } from "@automovie/interface";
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

  /** One finished drawing of a mount. */
  export interface IDrawing {
    /** The canvas that shows it. */
    readonly canvas: HTMLCanvasElement;

    /** Scene second drawn. */
    readonly seconds: number;

    /** How many drawings the mount finished before this one. */
    readonly index: number;
  }

  /**
   * The seconds a mount asks its producer for. An omitted field keeps the
   * mount's own clock: film seconds from 0 in real time, without an end and
   * between frames too.
   */
  export type IMountClock = Partial<
    Pick<
      IAutoMovieCompilerFilm.ITransport,
      "clock" | "interval" | "grid" | "rate" | "mode"
    >
  >;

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
     * Hear why the camera can draw no picture, and null once it can again.
     *
     * The mount then draws nothing and goes on. Without this it stops with the
     * reason as its error.
     */
    onRefused?: (reason: string | null) => void;

    /**
     * Return false to keep a completed static picture on an automatic frame.
     * The mount still follows the viewport and keeps time. It skips the
     * producer, drawing and publication until this returns true. The first
     * picture, a retry after a refusal, a changed viewport, context restoration
     * and explicit redraws do not depend on this decision.
     *
     * Omit this to run the producer on every visible frame. A caller that
     * opts in must invalidate its own scene, camera and display edits.
     */
    shouldDraw?: () => boolean;

    /** What the mount plays; from 0 in real time and without an end by default. */
    clock?: IMountClock;

    /**
     * Hear each finished drawing before the browser shows it.
     *
     * Copy the canvas inside this call to keep its pixels, since the browser
     * may clear the drawing buffer afterwards. An error stops the mount.
     */
    onDrawn?: (drawing: IDrawing) => void;

    /**
     * Hear an error thrown inside an animation frame after the mount stops and
     * releases. Without this, the error is rethrown from the frame callback.
     */
    onError?: (error: unknown) => void;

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
   *
   * The camera may be of any class and may hang on a moving object. It follows
   * the canvas's size as {@link AutoMovieViewerDisplay.IViewportCamera} tells;
   * a camera that keeps its projection is drawn in its own shape between bars.
   */
  export function mount(
    canvas: HTMLCanvasElement,
    scene: THREE.Scene,
    camera: THREE.Camera | AutoMovieViewerDisplay.IViewportCamera,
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
