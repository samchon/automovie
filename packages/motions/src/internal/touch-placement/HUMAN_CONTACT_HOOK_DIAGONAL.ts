/*
 * The freedom a hand holding an affordance has (`IAutoMovieMotionContactFreedom`),
 * read from the affordance alone, so every law that holds one declares the same
 * freedom for it:
 *
 * - a round section (`symmetry: "round"`) in a power grip: a cylinder about
 *   the wrapped axis, carried into the closed hand's frame, sliding along it
 *   over the part's usable length (its `length` less the hand's breadth, split
 *   evenly about the site) where the affordance declares a length;
 * - a round section in a hook grip: a hook about the same axis, the bar free to
 *   lie diagonally across the hooked fingers by `HOOK_DIAGONAL` either way
 *   about the palm's normal;
 * - a flat surface under the palm (`surface`, `ledge`, `stack-top` with no grip
 *   kind): a slab about the palm's normal;
 * - anything else: the whole frame held.
 */

/**
 * How far a hooked bar may lie off square across the fingers, degrees either
 * way: a sculler's forearm meets the shaft at about 40 to 45 degrees at the
 * catch with the wrist flat and the fingers hooked over the handle (row2k,
 * "The Grip", https://www.row2k.com/features/965/the-grip/; British Rowing,
 * "Get a grip", Rowing & Regatta, June 2011), the handle across the second
 * and third finger joints (Chenausky, "Get a Grip", Serious Sculling, 2008),
 * so the bar crosses the hooked fingers up to 45 degrees off square.
 */
export const HUMAN_CONTACT_HOOK_DIAGONAL: number = 45;
