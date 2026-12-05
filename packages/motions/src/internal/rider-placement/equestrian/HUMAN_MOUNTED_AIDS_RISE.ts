/*
 * A mounted rider's aids (`IAutoMovieMotionHumanMounted.IAid`): each aid rises
 * over `RISE` seconds from its onset, `latency` before the transition it cues,
 * holds until the transition, and is released over `RELEASE` seconds after it,
 * the prompt release after the horse responds that rein-tension studies
 * describe (Egenvall et al. 2019, Animals 9:712). The hands move along or
 * across their reins, the legs turn the foot about the ball on its stirrup, and
 * the seat tips the pelvis; a voice aid is an event only. Every amplitude is
 * provisional.
 */
/**
 * Seconds an aid takes to rise from its onset (provisional).
 */
export const HUMAN_MOUNTED_AIDS_RISE: number = 0.2;
