/**
 * 32 float32 steps, 32 * 2^-23, relative to the absolute products of a blend of baked rows.
 *
 * It holds for that blend alone. `boundSkinRounding` counts the skins that follow joints.
 */
export const SKIN_GPU_RELATIVE_ERROR: number = (1 / 262144);
