/*
 * The private solver behind `AutoMovieMotionHumanTrace`: a path's via points
 * in its frame, and the path timed through them.
 *
 * The geometric path is the minimum-jerk path through the via points (Flash
 * and Hogan 1985, J Neurosci 5:1688; `HumanMinimumJerkSpline`), at rest at
 * both ends and at every pen transition, and its timing the time-optimal one
 * under a box on each
 * coordinate's rate and acceleration (TOPP-RA, Pham and Pham 2018, IEEE T-RO
 * 34:645; `parametrizeHumanKnots`). A window longer than the time-optimal timing is
 * filled by scaling the time uniformly, which keeps the path's shape and
 * slows every rate in proportion (Hollerbach 1984, ASME J Dyn Syst Meas
 * Control 106:102), so the path stays within its limits.
 */
/**
 * How many via points a circle is drawn through, its start repeated at its
 * end: 24 points place each within 1.2 % of the radius of the arc between
 * its neighbours (sagitta `r (1 - cos(pi / 24))`), below a millimetre for
 * any hand-sized circle.
 */
export const HUMAN_TRACE_PATH_CIRCLE: number = 24;
