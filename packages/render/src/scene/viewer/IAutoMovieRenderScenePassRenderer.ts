import type * as THREE from "three";

import type { IAutoMovieRenderFramebufferRenderer } from "./IAutoMovieRenderFramebufferRenderer";

/**
 * The part of a `THREE.WebGLRenderer` one scene pass uses: drawing, tone
 * mapping and the shadow map it sets for the pass and restores after, and the
 * framebuffer access a pass with a picture of its own needs. Its clip planes,
 * when it carries any, keep the pass from skipping hidden geometry.
 */
export type IAutoMovieRenderScenePassRenderer = Pick<
  THREE.WebGLRenderer,
  "render" | "shadowMap" | "toneMapping" | "toneMappingExposure"
> &
  Partial<Pick<THREE.WebGLRenderer, "clippingPlanes">> &
  IAutoMovieRenderFramebufferRenderer;
