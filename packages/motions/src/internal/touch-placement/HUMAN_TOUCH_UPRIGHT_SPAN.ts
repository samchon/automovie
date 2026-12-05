/*
 * How a held vessel is turned about its own upright axis at a region, so the
 * arm that brings it there keeps it upright, and how far it is leaned.
 *
 * Standing a vessel upright fixes one axis of the hand; its turn about that
 * axis is free, and most of those turns ask the forearm and the wrist for more
 * than their range, so the resolver gives way on the rotation and the vessel
 * tilts. Each candidate turns the region's level normal by a multiple of `STEP`
 * degrees within `SPAN` either way (`facings`); each is solved on the posture,
 * and the facing whose reached hand keeps the vessel's axis nearest the asked
 * one is taken, the nearest to head on on a tie, so the first that keeps it
 * exactly ends the search. The turn about that axis is not counted, since it is
 * free. A lean toward the face is a turn of the axis about the level line
 * across the region (`tip`); the least lean that lets the arm drink is
 * `AutoMovieMotionHumanTouchDrink`'s.
 */

/**
 * The turn either way of head on a held vessel's facing is sought within,
 * degrees (provisional: past it the palm faces away from the region).
 */
export const HUMAN_TOUCH_UPRIGHT_SPAN: number = 90;
