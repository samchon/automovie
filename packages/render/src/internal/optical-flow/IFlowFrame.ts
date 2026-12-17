import type { IFlowSurface } from "./IFlowSurface";

/**
 * One placed second as forward flow reads it: the surfaces the camera draws,
 * the depth the GPU drew, and which surface point every pixel centre shows.
 *
 * {@link prepareFlowFrame} makes one; {@link measureForwardFlow} reads two.
 */
export interface IFlowFrame {
  /** Raster width in pixels. */
  readonly width: number;

  /** Raster height in pixels. */
  readonly height: number;

  /**
   * The shown cut entry and shot, as `entry:shot`, or null for a subject
   * without a cut. Two frames of different shots share no flow.
   */
  readonly shot: string | null;

  /**
   * The lowest clip `z / w` inside the camera's depth range: `-1` for
   * WebGL's convention, `0` for a reversed or WebGPU one.
   */
  readonly floor: -1 | 0;

  /** The CPU-readable surfaces, in traversal order. */
  readonly surfaces: readonly IFlowSurface[];

  /**
   * Top-down camera-space depth the GPU drew at each pixel centre, every mesh
   * included; `Infinity` where nothing was drawn.
   */
  readonly depth: Float32Array;

  /**
   * Top-down index into `surfaces` of the surface each pixel shows, or `-1`
   * where the pixel shows nothing, a surface the CPU cannot read, or no
   * triangle that matches the drawn depth.
   */
  readonly owner: Int32Array;

  /** Top-down triangle within the owner surface, or `-1`. */
  readonly triangle: Int32Array;

  /**
   * Top-down perspective-correct barycentric weights of the shown point, three
   * per pixel.
   */
  readonly weights: Float64Array;
}
