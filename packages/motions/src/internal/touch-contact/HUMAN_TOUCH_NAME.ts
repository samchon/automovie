import type { AutoMovieMotionHumanActionName } from "@automovie/interface";

/**
 * One or both hands touch a partner's or the performer's own region with a tap,
 * pat, stroke, rub, press, squeeze, hold or scratch (Jung et al. 2017). Social
 * touches and self-directed touches are rows of this one law, each stating
 * effector, region, kind and timing.
 *
 * The act is data over the authoring owners. The hand reaches its region in the
 * free-space transport time of its travel (`AutoMovieMotionHumanReach.measure`,
 * `transport` phase), repeats the kind's stroke `count` times
 * (`AutoMovieMotionHumanRepeat`: a lift off the region along its normal for a
 * tap or a pat, a slide along the region for a stroke, a rub or a scratch),
 * holds, and returns over the same transport (`AutoMovieMotionHumanReach.arm`,
 * or `both` for two hands). A region beyond the arm recruits the body by the
 * reach's recourse ladder: a grounded body rises, leans, turns and takes one
 * step toward a region off its own body; a seated or carried body only leans.
 * One hand's hold of a prop affordance that declares a grip takes it as a grip
 * does, without carrying the prop (`AutoMovieMotionHumanGrip.on`).
 *
 * Events: `ready` on the region (`strokeStart`), `strokeEnd` after the
 * repetitions, `relax` leaving. A touch may be cut before it arrives or from
 * `relax` on, into standing, a walk, a gesture or another touch, the declined
 * handshake's rule.
 */
/**
 * The action's name.
 */
export const HUMAN_TOUCH_NAME: AutoMovieMotionHumanActionName = "touch";
