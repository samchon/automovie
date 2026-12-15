import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";

/**
 * Release a still-live owned cube depth handle after native target disposal.
 * Three r186 allocates cube depth outside its source-upload cache, so public
 * Texture.dispose can clear SDK bookkeeping while leaving this allocation.
 * Check the native lifetime first: an SDK that already released it needs no
 * supplemental delete. Public resetState reconciles native bindings, then the
 * caller's separate target, face and mip are restored independently.
 */
export function retireShadowCubeDepth(
  renderer: IAutoMovieRenderFramebufferRenderer,
  handle: WebGLTexture,
): void {
  const restore: () => void = captureFramebufferRestore(renderer);
  const gl: IAutoMovieRenderFramebufferContext = renderer.getContext();
  restoreRenderModeState([
    (): void => {
      if (gl.isTexture(handle)) gl.deleteTexture(handle);
    },
    (): void => {
      renderer.resetState();
    },
    restore,
  ]);
}
