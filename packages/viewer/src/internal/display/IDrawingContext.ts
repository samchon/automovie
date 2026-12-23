/** The part of a WebGL context the size of a picture depends on. */
export interface IDrawingContext {
  /** Width of the buffer the browser gave, pixels. */
  readonly drawingBufferWidth: number;

  /** Height of the buffer the browser gave, pixels. */
  readonly drawingBufferHeight: number;

  /** Names the largest side of a texture. */
  readonly MAX_TEXTURE_SIZE: number;

  /** Names the largest side of a renderbuffer. */
  readonly MAX_RENDERBUFFER_SIZE: number;

  /** Names the largest viewport, width before height. */
  readonly MAX_VIEWPORT_DIMS: number;

  /** Read one named limit of the graphics device. */
  getParameter(name: number): unknown;
}
