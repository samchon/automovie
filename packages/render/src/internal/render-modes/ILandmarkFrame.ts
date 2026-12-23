import type * as THREE from "three";

import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";

/** One frame that keypoints are drawn over, at the output raster. */
export interface ILandmarkFrame {
  /** The renderer drawing the frame. */
  readonly renderer: IAutoMovieRenderFramebufferRenderer &
    Pick<THREE.WebGLRenderer, "autoClear" | "render">;

  /** The scene the pose pass was applied to. */
  readonly scene: THREE.Scene;

  /** The camera drawing the frame. */
  readonly camera: THREE.Camera;

  /** Raster width in pixels. */
  readonly width: number;

  /** Raster height in pixels. */
  readonly height: number;
}
