import type { AutoMovieMotionHumanActionKey } from "@automovie/interface";

/**
 * A lunge that closes both hands on a victim
 * (`IAutoMovieMotionHumanLungeGrab`), as a shambler breaks from its walk. The
 * grab is the stage-fight grab, both palms squeezing the victim's regions
 * (`touch`), planned from where the lunge leaves the body: the leading foot
 * steps long toward the victim over one step period (the default `step.period`) while the
 * rear foot stays planted, and the root travels the length the arms lack on one
 * minimum-jerk profile, ending between the feet, so the hands reach as the body
 * arrives. The lunge's length is what the arms lack to reach the regions from
 * where the body stands; a victim further than the longest lunge is refused
 * with the distance named.
 */
/**
 * The action's name.
 */
export const HUMAN_LUNGE_GRAB_NAME: AutoMovieMotionHumanActionKey = "lungeGrab";
