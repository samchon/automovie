/**
 * A numeric floor on the step, metres, and on the front and trail shares,
 * steps: it keeps the period and the shares positive and finite for a
 * vanishing step, and lies under any value a gait produces (a walk's front is
 * half a step, a step tens of centimetres).
 */
export const WALK_PACE_FLOOR: number = 0.05;
