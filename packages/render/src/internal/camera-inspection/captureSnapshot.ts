import * as THREE from "three";

import type { IAutoMovieRenderViewerSnapshot } from "../../scene/IAutoMovieRenderViewerSnapshot";
import type { IAutoMovieRenderViewerSnapshotOptions } from "../../scene/IAutoMovieRenderViewerSnapshotOptions";
import type { IAutoMovieRenderViewerSnapshotRenderer } from "../../scene/IAutoMovieRenderViewerSnapshotRenderer";

/** Render and encode one viewer snapshot through the borrowed renderer. */
export function captureSnapshot(
  renderer: IAutoMovieRenderViewerSnapshotRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  options: IAutoMovieRenderViewerSnapshotOptions = {},
): IAutoMovieRenderViewerSnapshot {
  const mimeType: string = options.mimeType ?? "image/png";
  renderer.render(scene, camera);
  return {
    width: renderer.domElement.width,
    height: renderer.domElement.height,
    mimeType,
    dataUrl: renderer.domElement.toDataURL(mimeType, options.quality),
  };
}
