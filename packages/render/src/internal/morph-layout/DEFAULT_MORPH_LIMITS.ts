import type { IMorphLimits } from "./IMorphLimits";

/**
 * What every device under WebGL 2 can hold, so a plan made without a device
 * fits any: a thousand million entries in a table. The renderer sends the
 * weights of more targets than its uniforms hold in a texture, so their number
 * has no limit.
 *
 * @reference WebGL 2.0 specification, section 3.7.11 and OpenGL ES 3.0.6, table
 *   6.28: MAX_TEXTURE_SIZE is at least 2048, MAX_ARRAY_TEXTURE_LAYERS at least 256.
 */
export const DEFAULT_MORPH_LIMITS: IMorphLimits = {
  textureSize: 2048,
  layers: 256,
  targets: Infinity,
};
