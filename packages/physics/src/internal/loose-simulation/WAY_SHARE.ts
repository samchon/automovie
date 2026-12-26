/**
 * Share of the tolerance by which a cubic through two states that follow each other may miss a movement
 * that is known as a whole, as a flight and a ride are.
 *
 * It has no unit. The stored curve may miss the states by a tenth of the tolerance, so both together stay
 * within a sixth of it.
 */
export const WAY_SHARE: number = 1 / 20;
