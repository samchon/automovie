import type { IFlowSurface } from "./IFlowSurface";

/** What `prepareFlowFrame` reads of one placed second. */
export interface IPrepareFlowFrameProps {
  /** Raster width in pixels. */
  readonly width: number;

  /** Raster height in pixels. */
  readonly height: number;

  /** The shown entry and shot, as `entry:shot`, or null without a cut. */
  readonly shot: string | null;

  /** The lowest clip `z / w` of the camera's depth range. */
  readonly floor: -1 | 0;

  /** The CPU-readable surfaces. */
  readonly surfaces: readonly IFlowSurface[];

  /**
   * Bottom-up RGBA floats as `readPixels` returns them: the reciprocal of
   * camera-space depth in red, zero where nothing was drawn, and alpha zero
   * where the drawn surface cannot be read on the CPU.
   */
  readonly inverse: Float32Array;
}
