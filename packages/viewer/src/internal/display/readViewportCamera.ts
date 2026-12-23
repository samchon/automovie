import type * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

/** The camera of a viewport, whether given alone or with its owner's resizer. */
export function readViewportCamera(
  camera: THREE.Camera | AutoMovieViewerDisplay.IViewportCamera,
): AutoMovieViewerDisplay.IViewportCamera {
  return "isCamera" in camera ? { camera } : camera;
}
