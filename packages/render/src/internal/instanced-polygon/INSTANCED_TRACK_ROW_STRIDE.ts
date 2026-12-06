/**
 * Scalar lanes per packed display row: `[tx, ty, tz, a, qx, qy, qz, qw]`.
 *
 * Maps to two RGBA32F texels on the GPU: texel 0 holds translation and root
 * chest compression (`a`), texel 1 holds the unit rotation quaternion.
 */
export const INSTANCED_TRACK_ROW_STRIDE: number = 8;
