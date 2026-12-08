/**
 * The coverage below which a seal discards a fragment: half an 8-bit step, so a
 * texel or a colour with any stored coverage seals.
 */
export const SURFACE_GRAPHIC_SEAL_ALPHA: number = 1 / 510;
