import type * as THREE from "three";

import type { IAutoMovieRenderFramebufferContext } from "./IAutoMovieRenderFramebufferContext";

/**
 * The part of a `THREE.WebGLRenderer` a framebuffer save, a native attachment
 * query and its release read and write: the destination, viewport and scissor,
 * the WebGL context and the renderer's cached GL state.
 */
export type IAutoMovieRenderFramebufferRenderer = Pick<
  THREE.WebGLRenderer,
  | "getRenderTarget"
  | "setRenderTarget"
  | "getActiveCubeFace"
  | "getActiveMipmapLevel"
  | "getViewport"
  | "setViewport"
  | "getScissor"
  | "setScissor"
  | "getScissorTest"
  | "setScissorTest"
  | "getCurrentViewport"
  | "resetState"
> &
  IAutoMovieRenderFramebufferRenderer.IFramebufferContext;

/** The rendering context a framebuffer renderer exposes. */
export namespace IAutoMovieRenderFramebufferRenderer {
  /** Access to the rendering context the renderer drives. */
  export interface IFramebufferContext {
    /** The context whose framebuffer and textures the renderer drives. */
    getContext(): IAutoMovieRenderFramebufferContext;
  }
}
