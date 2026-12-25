/**
 * Movement below which a trail sample counts as still, metres. A micrometre is far
 * below a pixel of any picture and far above the rounding of a place in the world.
 */
export const TRAIL_STILL_DISTANCE: number = 1e-6;
