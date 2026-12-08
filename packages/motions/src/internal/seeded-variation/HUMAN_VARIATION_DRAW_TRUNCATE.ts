/*
 * The draws and the bound rules every slot function of the seeded variation
 * shares.
 *
 * A draw is one repeat's values from a slot's stream: uniform values, normal
 * values truncated at `TRUNCATE` spreads, or a point of a disc of `TRUNCATE`
 * spreads. A bound rule turns a slot's room into the largest offset: the cell
 * rule keeps a value in its name's cell, and the scalar offset shrinks a spread
 * until `TRUNCATE` spreads fit a bound. A slot shrinks every performer by the
 * factor that fits the widest source (`humanVariationWidest`), so a bound
 * never erases skill's ratio or `variation`'s proportion.
 * `motionHumanVariation` states what a slot, a spread and a stream are.
 */

/**
 * How many spreads from its mean a component may lie (provisional; the two
 * spreads `motionManner.BOUNDS` uses, checked by
 * `test_motion_compose_variation_bounded`).
 */
export const HUMAN_VARIATION_DRAW_TRUNCATE: number = 2;
