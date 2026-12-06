/**
 * Rays along each side of the frame: 24, so the 576 rays resolve a near share
 * to 1/576 of the frame while the whole grid costs less than the triangle
 * reads it follows.
 */
export const NEAR_SURFACE_GRID: number = 24;
