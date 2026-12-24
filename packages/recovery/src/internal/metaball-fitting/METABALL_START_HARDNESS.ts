/**
 * Hardness a ball starts from when none is stated.
 *
 * Along a radius, the density `a (1 - x²)³` has its inflection at `x² = 1/5`.
 * This hardness puts the visible surface there, `a = (5/4)³`. The first-order
 * distance of the ball is then exact to the second order, so the first step
 * already lands near the surface.
 */
export const METABALL_START_HARDNESS: number = 125 / 64;
