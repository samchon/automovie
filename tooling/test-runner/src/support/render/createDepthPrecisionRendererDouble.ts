import type { IAutoMovieRenderDepthPrecisionRenderer } from "@automovie/render";

/**
 * A renderer whose bound draw framebuffer reports `bits` depth bits and whose
 * capabilities select the given depth projection, without a GPU.
 *
 * Depth-precision admission reads only these two seams, so its decisions are
 * observed by choosing the reported bit count and projection flags.
 */
export function createDepthPrecisionRendererDouble(
  bits: number | null,
  logarithmic: boolean = false,
  reversed: boolean = false,
): IAutoMovieRenderDepthPrecisionRenderer {
  /** WebGL's `DEPTH_BITS` parameter name. */
  const DEPTH_BITS = 0x0d56;
  return {
    capabilities: {
      logarithmicDepthBuffer: logarithmic,
      reversedDepthBuffer: reversed,
    },
    getContext: () => ({
      DEPTH_BITS,
      getParameter: (parameter: number): number | null =>
        parameter === DEPTH_BITS ? bits : null,
    }),
  };
}
