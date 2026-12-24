import type { IDisplayCompositor } from "./IDisplayCompositor";
import type { IDisplayTextureResidency } from "./IDisplayTextureResidency";

/**
 * The compositor's current RGBA8, mipmap-free display-copy extent. Both
 * source sampler uniforms and the saved display can upload, even for a
 * one-layer fade, so their conservative resident closure holds three copies.
 */
export function readDisplayTextureResidency(
  compositor: Pick<IDisplayCompositor, "width" | "height">,
): IDisplayTextureResidency {
  return {
    width: compositor.width,
    height: compositor.height,
    copies: ["incoming", "outgoing", "completed"],
  };
}
