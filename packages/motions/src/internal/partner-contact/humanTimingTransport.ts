/*
 * How long an effector takes to travel a distance.
 *
 * Two rules, and which one a movement takes:
 *
 * - humanTimingTransport: a movement in free space (a
 *   gesture's preparation, a hand to a rest place, a retraction) lasts `0.25 +
 *   0.5 D` seconds for `D` metres. Provisional: a gesture's preparation lasts a
 *   few tenths of a second and reaching time grows with distance (Fitts 1954).
 * - humanTimingAimed: a movement that must stop on a
 *   target of a given width lasts `a + b lg A + c W` for an amplitude `A` in
 *   millimetres and a width `W`, the two-factor model McIntosh, Mon-Williams
 *   and Tresilian (2018, J. Exp. Psychol. Hum. Percept. Perform. 44:1022,
 *   table
 *
 *   1. Fitted to reach-to-grasp times, with a = -306.07 ms, b = 297.27 ms per decade
 *        and c = 0.65 ms per millimetre (r^2 = 0.97). Amplitudes below the
 *        study's shortest (170 mm) take its value, since the fit is not valid
 *        there.
 *
 * motionHumanTiming.of chooses: a place that is solid and has a
 * width is aimed at, any other is travelled to.
 */
/*
 * The free-space rule's time at no distance, seconds (provisional).
 */
/**
 * The time of a movement in free space.
 * Parameter distance: Metres travelled.
 * Returns: Seconds.
 */
export function humanTimingTransport(distance: number): number {
  return HUMAN_TIMING_BASE + HUMAN_TIMING_RATE * Math.max(0, distance);
}

const HUMAN_TIMING_BASE: number = 0.25;

/**
 * The free-space rule's seconds per metre (provisional).
 */
const HUMAN_TIMING_RATE: number = 0.5;
