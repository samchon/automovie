import * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";
import { mountDisplay } from "./mountDisplay";

/**
 * Mount a WebGL viewer on a canvas and run its frame loop on the browser's
 * animation frames. A failure while mounting releases what was created.
 *
 * @param canvas Canvas to draw into.
 * @param scene Scene to render.
 * @param given Camera that follows the canvas, alone or with its own resizer.
 * @param onFrame Producer called with each frame's scene seconds.
 * @param options Graphics context and frame producer settings.
 * @returns The handle that controls and releases the mount.
 */
export function mountViewer(
  canvas: HTMLCanvasElement,
  scene: THREE.Scene,
  given: THREE.Camera | AutoMovieViewerDisplay.IViewportCamera,
  onFrame: AutoMovieViewer.FrameProducer,
  options?: AutoMovieViewer.IMountOptions,
): AutoMovieViewer.IHandle {
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
    canvas,
    antialias: options?.antialias ?? true,
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? false,
  });
  return mountDisplay(renderer, canvas, scene, given, onFrame, options);
}
