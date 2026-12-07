import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/*
 * Heel strikes entrained to a beat track: which beat each strike answers and
 * when it lands, by the linear phase-correction model of sensorimotor
 * synchronisation (Vorberg and Wing 1996, reviewed by Repp 2005, Psychon Bull
 * Rev 12:969).
 *
 * A locked walker's k-th heel strike answers beat `b0 + k`, `b0` set so the
 * cadence's foot strikes first on its `index` beat, or on the beat nearest that
 * strike when no index is given. Its asynchrony, strike minus beat, follows
 * `A(k+1) = (1 - alpha) A(k) + T(k) - C`, with `C` the beat's period, `T(k)`
 * the walker's timer interval (the period drawn with Wing and Kristofferson's
 * timing variability, `HumanSkill.jitter`, which carries the motor part too)
 * and `alpha` the correction gain, discipline's
 * (`HUMAN_ATTRIBUTE_EFFECTS.discipline .correction`). The first strike keeps
 * the plan's own second, so its asynchrony is where the walker set off, and the
 * correction draws the strikes onto the beats from there. Whether a walker
 * locks at all is drawn against discipline's share (`discipline.lock`: 62 % of
 * side-by-side civilian pairs lock step frequency, Nessler and Gilliland 2009;
 * drilled troops all do); one who does not keeps its own tempo. After the
 * track's last beat the steps keep the plan's own times.
 */

/**
 * The action-clock inputs needed by sensorimotor phase correction.
 */
export type IWalkCadenceContext = Pick<
  IAutoMovieMotionHumanActionContext,
  "attributes" | "cue" | "random" | "skill" | "offset"
>;
