import type { IAutoMovieCamera } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDepthPrecisionRenderer } from "../../scene/camera/IAutoMovieRenderDepthPrecisionRenderer";

export interface IEvaluateViewerCameraDepthPrecisionProps {
  /**
   * Viewer renderer whose currently bound draw framebuffer receives the shot.
   */
  renderer: IAutoMovieRenderDepthPrecisionRenderer;
  /**
   * Portable resolved camera declaration.
   */
  source: Pick<IAutoMovieCamera, "id" | "near" | "far" | "depthPrecision">;
  /**
   * Three camera built from that declaration.
   */
  realized: THREE.PerspectiveCamera;
}
