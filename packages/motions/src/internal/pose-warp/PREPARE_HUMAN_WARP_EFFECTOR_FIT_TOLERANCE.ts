/**
 * How closely an effector warp's hand or foot follows its warped path, metres,
 * and the rounds of refitting it takes at most: where the limb's fit gives way
 * on the hand's or foot's rotation, the end joint is moved again by what the
 * effector still misses, a contraction that gains about a decimal digit a
 * round.
 */
export const PREPARE_HUMAN_WARP_EFFECTOR_FIT_TOLERANCE: number = 1e-9;
