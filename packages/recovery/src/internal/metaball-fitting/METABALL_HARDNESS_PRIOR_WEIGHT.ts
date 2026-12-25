/**
 * Weight of the weak prior pulling an unconstrained ball's hardness toward
 * {@link METABALL_START_HARDNESS}.
 *
 * Keeps a lone or unblended ball's hardness uniquely determined without
 * biasing high-hardness blends against data observations.
 */
export const METABALL_HARDNESS_PRIOR_WEIGHT: number = 1e-2;
