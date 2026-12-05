/*
 * The lunge's hands over time (`HumanLunge`): which hand holds the line and
 * which the whip, and how they change over at a change of rein.
 *
 * Before the change the first hand holds the line and the other the whip. Over
 * the change's first `transition` the line hand brings the line in to the
 * middle (the horse's ride moves the line there) while the whip hand comes to
 * it and closes on the line `GAP` nearer the horse, the whip still in it;
 * through the second both hold the line, and halfway through it the first hand,
 * its palm on the line where the whip's handle runs back from the other fist,
 * closes on the whip too, the other letting it go at the phase's end, so both
 * hold it between and it is never unheld; over the third the first hand goes
 * out with the whip to its side and the other keeps the line as the ride
 * carries it out to that side.
 */
/**
 * The distance along the line between the two fists while both hold it,
 * metres (provisional): a hand's breadth.
 */
export const HUMAN_LUNGE_CHANGE_GAP: number = 0.1;
