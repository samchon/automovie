/** The part of a WebGL context a framebuffer save reads: the scissor state. */
export type IAutoMovieRenderFramebufferContext = Pick<
  WebGLRenderingContext,
  "SCISSOR_BOX" | "SCISSOR_TEST" | "getParameter" | "isEnabled"
>;
