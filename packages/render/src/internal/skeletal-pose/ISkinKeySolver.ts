import type { ISkinKeyRequest } from "./ISkinKeyRequest";
import type { ISkinSurface } from "./ISkinSurface";

/**
 * Solve a skin's surface at single poses, without a drawn buffer.
 *
 * Each result depends on its request alone, never on the solves before it.
 */
export interface ISkinKeySolver {
  /** Solve the positions of a pose. Its surface is not shaded yet. */
  readonly solve: (request: ISkinKeyRequest) => ISkinSurface;

  /**
   * Shade a surface that `solve` returned for the same pose.
   *
   * Only a key is drawn, so a pose that becomes none needs no normals.
   */
  readonly shade: (request: ISkinKeyRequest, surface: ISkinSurface) => ISkinSurface;
}
