/**
 * A numeric floor on the ramp up's formula, seconds, keeping it positive
 * where the gait's first swing would end before its first heel strike's lead;
 * a millisecond, under a film frame.
 */
export const WALK_PACE_SHORTEST_RAMP: number = 1e-3;
