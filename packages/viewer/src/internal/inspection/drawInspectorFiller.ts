import type { IAutoMovieColor } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

/**
 * Draw a film gap's solid linear colour with a renderer that only draws scenes.
 *
 * An empty scene over that backdrop clears to the same colour as a clear of the
 * canvas, so a gap needs no compositor.
 */
export function drawInspectorFiller(
  renderer: Pick<IAutoMovieViewerInspectorSceneHost.IRenderer, "render">,
  filler: Readonly<IAutoMovieColor>,
): void {
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(filler.r, filler.g, filler.b);
  renderer.render(scene, new THREE.Camera());
}
