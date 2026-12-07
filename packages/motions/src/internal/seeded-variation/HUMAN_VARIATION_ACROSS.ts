/*
 * The seeded offset of a symbolic slot: how one performance of an action
 * differs from the next.
 *
 * A slot is one authored value of a law: a place, a strike point, a direction,
 * an amount, a duration, a pause, an elbow place, an elbow bend or a path's
 * curvature. A symbolic owner resolves the slot to one value; a law passes that
 * value through the function of its slot type here with a slot key, and a
 * primitive reads the result. The result has the type of the input.
 *
 * The offset's spread at `variation` 1 is a row of `SPREADS`, read between its
 * novice and its elite value on the performer's `path` axis for a spatial slot
 * and on the `timing` axis for a temporal one; `variation` scales it linearly.
 * Every component is a normal truncated at `TRUNCATE` spreads. An offset is
 * bounded without clamping: the spread is multiplied by one factor of at most
 * 1, the largest for which the offset at `TRUNCATE` stays inside the slot's
 * bound, so no value piles up at a bound.
 *
 * A named value keeps its name. On an axis of names, the bound is `MARGIN` of
 * the distance from the value to the nearer edge of its name's cell, an edge
 * being the midpoint with the neighbouring name, so the varied value is still
 * nearer to its own name than to any other.
 *
 * The truncation, the margin and the draws are
 * `AutoMovieMotionHumanVariationDraw`'s. A place's offset is
 * `AutoMovieMotionHumanVariationPlace`'s; an amount's, an elbow's and a
 * curvature's are `AutoMovieMotionHumanVariationForm`'s.
 *
 * A slot's draws come from its own stream, keyed by the chain seed, the
 * performer, the action's id and the slot key, so adding or removing a slot
 * moves no other slot. The repeat of the action is the index into the slot's
 * low-discrepancy sequence, so consecutive repeats land apart. Without
 * variation every function returns its input and reads no draw.
 */
/**
 * The spread across a movement's arrival direction as a share of the spread
 * along it (provisional ratio; the ellipse's direction is from Gordon et al.
 * 1994, Exp Brain Res 99:97, and van Beers et al. 2004, J Neurophysiol
 * 91:1050).
 */
export const HUMAN_VARIATION_ACROSS: number = 0.5;
