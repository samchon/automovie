import type { AutoMovieMotionHumanActionKey } from "@automovie/interface";

/**
 * A touch with the leg while standing (effectors below the hip): the toes, the
 * heel or the knee of one leg is brought onto a place and held there, the other
 * leg bearing the body.
 *
 * The body first moves over its standing foot: the root is shifted level until
 * the pelvis stands over that ankle, or, with balance asked
 * (`IAutoMovieMotionHumanBalance`), until the centre of mass does
 * (`prepareHumanBalanceCentreOf`), the standing leg keeping its planted goal.
 * The moving leg is then a goal of the posture resolver, as an arm is: for the
 * toes and the heel the ankle is placed so that part of the foot, read in the
 * foot's rest frame and turned as the foot stood at the entry, lies on the
 * place; for the knee the thigh's length fixes where the hip must be, so the
 * root is shifted further along the level line to the place until the knee, the
 * leg's bend hint, is exactly a thigh from the displayed hip, and the shank
 * hangs from it with the foot left free, since a foot held as it stood would
 * state another plane for the knee. A place the leg does not reach so is
 * refused.
 *
 * Events: `ready` on the place, `strokeEnd` and `relax` at the hold's end, as a
 * touch's. The leg may be cut from `relax` on.
 *
 * First pass: the foot's parts are offsets of the ankle (provisional where
 * marked), the shin is the round kick's and has no slow stroke here, the
 * contact is not declared as a window, and the standing balance is the static
 * one, not checked through the lift.
 */
/**
 * The action's name.
 */
export const HUMAN_LEG_TOUCH_NAME: AutoMovieMotionHumanActionKey = "legTouch";
