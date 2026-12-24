import type * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";

/** A mounted scene and what its loop needs of the browser and the renderer. */
export interface IViewerMount {
  /** Canvas drawn into, handed to those who hear of a drawing. */
  readonly canvas: HTMLCanvasElement;

  /** Scene drawn. */
  readonly scene: THREE.Scene;

  /** Camera drawn through. */
  readonly camera: THREE.Camera;

  /** Producer called with each frame's second. */
  readonly onFrame: AutoMovieViewer.FrameProducer;

  /** The caller's settings. */
  readonly options?: AutoMovieViewer.IMountOptions;

  /** The browser's animation frames. */
  readonly frames: IViewerMountFrames;

  /**
   * Bring the drawing buffer to the canvas as it is laid out now.
   *
   * @returns The size drawn with, null for a canvas without a pixel, and
   *   whether the buffer or the projection changed.
   */
  follow(): IViewerMountSize;

  /**
   * Draw the scene through the camera.
   *
   * @returns False when the camera can draw no picture and nothing was drawn.
   */
  render(): boolean;

  /** Stop the loop, then release the renderer and what it holds. */
  release(stopLoop: () => void): void;
}

/** Ask for and take back animation frames. */
interface IViewerMountFrames {
  /** Call back once before the next repaint, with the wall clock in milliseconds. */
  request(frame: (nowMs: number) => void): number;

  /** Drop a frame asked for. */
  cancel(id: number): void;
}

/** What following the canvas came to. */
interface IViewerMountSize {
  /** The size drawn with, or null when there is nothing to draw on. */
  readonly size: AutoMovieViewerDisplay.IDrawingSize | null;

  /** Whether the drawing buffer or the projection changed. */
  readonly changed: boolean;
}
