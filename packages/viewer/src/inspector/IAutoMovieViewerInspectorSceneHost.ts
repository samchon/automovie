import type {
  IAutoMovieRenderAllocations,
  IAutoMovieRenderFilmIndirectRenderer,
  IAutoMovieRenderSectionRenderer,
} from "@automovie/render";
import type * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../display/AutoMovieViewerDisplay";

/**
 * What the inspector's scene mount takes from the page: a renderer, the
 * animation-frame clock and the canvas size.
 *
 * `AutoMovieViewerInspector.createCanvasHost` gives the browser's: a `WebGLRenderer`
 * whose finished pictures are copied to the canvas, `requestAnimationFrame` and
 * the canvas's layout size. A unit
 * test gives recording doubles, so the mount's lifecycle runs without a
 * browser.
 */
export interface IAutoMovieViewerInspectorSceneHost {
  /**
   * Create the renderer one mount draws with; the mount disposes it when it
   * ends.
   */
  createRenderer(
    measure?: boolean,
  ): IAutoMovieViewerInspectorSceneHost.ICreated;

  /**
   * Run `callback` once before the next repaint with the frame's time in
   * milliseconds, and return a handle `cancelFrame` takes.
   */
  requestFrame(callback: (nowMs: number) => void): number;

  /** Cancel a pending frame so its callback never runs. */
  cancelFrame(handle: number): void;

  /**
   * Open an audio device; the mount closes it when it ends. A host without one
   * gives a silent inspector.
   */
  openAudio?(): AudioContext;

  /**
   * The size to draw at now: CSS pixels of the drawing area and the device
   * pixel ratio.
   */
  size(): IAutoMovieViewerInspectorSceneHost.ISize;

  /**
   * Release the graphics context that the host keeps for its mounts. The host's
   * owner calls it after the last mount has ended; a host that keeps none leaves
   * it out.
   */
  dispose?(): void;
}

/** The renderer and size records a scene host returns. */
export namespace IAutoMovieViewerInspectorSceneHost {
  /** A created renderer and, when it is a WebGL one, that renderer as such. */
  export interface ICreated {
    /** The renderer the mount draws with. */
    renderer: IRenderer;

    /** Context storage observed since the first measured mount. */
    allocations?: IAutoMovieRenderAllocations;

    /**
     * The same renderer as a `THREE.WebGLRenderer`, or null for one that is
     * not: a subject's render-target work and a transition's compositing need
     * its native targets.
     */
    compositor: THREE.WebGLRenderer | null;

    /**
     * Where finished pictures are shown, for a renderer with a canvas of its
     * own. Without it the renderer's canvas is the one on the page, which shows
     * every picture as it is drawn: the first of the request alone, and with one
     * sample a side of a pixel.
     */
    page?: IPage;
  }

  /** The place on a page that finished pictures are copied to. */
  export interface IPage {
    /** Give it a size in device pixels, and clear it. */
    open(size: AutoMovieViewerDisplay.IDrawingExtent): void;

    /**
     * Copy the picture in the lower left corner of the renderer's canvas to an
     * area, in the task that drew it.
     */
    place(area: IArea): void;
  }

  /** A rectangle of a page in device pixels, from its upper left corner. */
  export interface IArea extends AutoMovieViewerDisplay.IDrawingExtent {
    /** Pixels from the left edge. */
    readonly x: number;

    /** Pixels from the top edge. */
    readonly y: number;
  }

  /**
   * The part of `THREE.WebGLRenderer` the inspector's mount calls, including
   * what `AutoMovieRenderFilmResponseStage` and `AutoMovieRenderFilmIndirectStage` drive
   * when a subject supplies optics and shading.
   */
  export interface IRenderer
    extends
      IAutoMovieRenderSectionRenderer,
      IAutoMovieRenderFilmIndirectRenderer {
    /** Draw a scene through a camera into the canvas. */
    render(scene: THREE.Object3D, camera: THREE.Camera): void;

    /** Set the device pixel ratio the drawing buffer is scaled by. */
    setPixelRatio(ratio: number): void;

    /**
     * Size the drawing buffer in CSS pixels; `updateStyle` false leaves the
     * canvas's layout to the page.
     */
    setSize(width: number, height: number, updateStyle?: boolean): void;

    /**
     * Release the renderer's GPU resources. The context is not lost, so a later
     * renderer on the same canvas draws.
     */
    dispose(): void;
  }

  /** The drawing size the host reports. */
  export interface ISize {
    /** Drawing width, CSS pixels. */
    width: number;

    /** Drawing height, CSS pixels. */
    height: number;

    /** Device pixels per CSS pixel. */
    pixelRatio: number;

    /**
     * Height the page's caption under a picture takes when it shows several, CSS
     * pixels; 0 by default.
     */
    caption?: number;
  }
}
