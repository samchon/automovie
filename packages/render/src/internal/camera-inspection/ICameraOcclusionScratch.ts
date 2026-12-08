import type { ICameraOcclusionMasks } from "./ICameraOcclusionMasks";

/**
 * Mask resources one placed picture reuses across its occlusion audits.
 *
 * The target keeps its storage while the requested extent is unchanged, as
 * three's `RenderTarget.setSize` does, and the readback array lives until the
 * extent changes or the target is discarded.
 */
export interface ICameraOcclusionScratch {
  /** The scratch target sized to the region, with the two mask materials. */
  masks(width: number, height: number): ICameraOcclusionMasks;

  /** The readback array for a region of the given size. */
  readback(width: number, height: number): Uint8Array;

  /** Dispose the target and readback array after a refused read. */
  discardTarget(): void;
}
