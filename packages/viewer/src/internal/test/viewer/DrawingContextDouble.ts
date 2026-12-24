import type { IDrawingContext } from "../../display/IDrawingContext";

/** A context with settable limits whose browser gives buffers up to a side. */
export class DrawingContextDouble implements IDrawingContext {
  /** Names the texture limit. */
  public readonly MAX_TEXTURE_SIZE: number = 1;

  /** Names the renderbuffer limit. */
  public readonly MAX_RENDERBUFFER_SIZE: number = 2;

  /** Names the viewport limit. */
  public readonly MAX_VIEWPORT_DIMS: number = 3;

  /** The buffer given last, width before height. */
  public buffer: [number, number] = [0, 0];

  /**
   * @param limits_ Texture, renderbuffer, viewport width and viewport height
   *   limits, or null for a lost context.
   * @param given_ Longest side of a buffer the browser gives.
   */
  public constructor(
    private readonly limits_: readonly [number, number, number, number] | null,
    private readonly given_: number,
  ) {}

  /** Width of the buffer given. */
  public get drawingBufferWidth(): number {
    return this.buffer[0];
  }

  /** Height of the buffer given. */
  public get drawingBufferHeight(): number {
    return this.buffer[1];
  }

  /** Answer one limit, or null once lost. */
  public getParameter(name: number): unknown {
    if (this.limits_ === null) return null;
    if (name === this.MAX_VIEWPORT_DIMS) return this.limits_.slice(2);
    return this.limits_[name - 1];
  }

  /** Give a buffer for a canvas sized as three.js sizes it, whole or shrunk. */
  public readonly set = (
    width: number,
    height: number,
    ratio: number,
  ): void => {
    const [w, h]: [number, number] = [
      Math.floor(width * ratio),
      Math.floor(height * ratio),
    ];
    const scale: number = Math.min(1, this.given_ / Math.max(w, h));
    this.buffer = [Math.floor(w * scale), Math.floor(h * scale)];
  };
}
