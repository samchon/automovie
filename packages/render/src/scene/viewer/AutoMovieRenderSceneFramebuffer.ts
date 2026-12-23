import type * as THREE from "three";

import { readFramebufferDestinationEncoding } from "../../internal/raster-processing/readFramebufferDestinationEncoding";
import { readFramebufferStorage } from "../../internal/raster-processing/readFramebufferStorage";
import type { IAutoMovieRenderFramebufferStorage } from "./IAutoMovieRenderFramebufferStorage";

/** Public operations for Auto Movie Scene Framebuffer. */
export namespace AutoMovieRenderSceneFramebuffer {
  /**
   * Read what the colour attachment that the renderer draws into can hold: its
   * bits, the distance between its levels, its greatest value, and whether it
   * has alpha. Formats of ten bits and of small floats are described like the
   * common ones, with what they lose.
   *
   * The driver is asked for the bound attachment itself, so nothing is inferred
   * from texture settings, and nothing is bound, allocated or changed. An
   * attachment that a picture cannot be drawn into is refused: an incomplete
   * framebuffer, integer components, a missing colour channel, or fewer than
   * eight normalized bits of one.
   */
  export function readStorage(
    renderer: Pick<THREE.WebGLRenderer, "getContext">,
  ): IAutoMovieRenderFramebufferStorage {
    return readFramebufferStorage(renderer);
  }

  /**
   * Read whether the colour attachment that the renderer draws into converts
   * linear values to sRGB. It refuses what {@link readStorage} refuses.
   */
  export function readDestinationEncoding(
    renderer: Pick<THREE.WebGLRenderer, "getContext">,
  ): "linear" | "srgb" {
    return readFramebufferDestinationEncoding(renderer);
  }
}
