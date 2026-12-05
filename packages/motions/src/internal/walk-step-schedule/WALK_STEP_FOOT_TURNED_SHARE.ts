/**
 * The share of its straight push-off pitch a foot turned from the pelvis by
 * `walkReach.TWIST` keeps: the ankle plantarflexion at toe-off of a step turn
 * against straight walking, 1.37° against 10.37° (Ficanha, Rastgaar, Moridian
 * and Mahmoudian 2013, ASME DSCC2013-3782, motion capture; the straight value
 * as the same group reports it in US patent 9,849,003), a turning step
 * pivoting more and pushing less in the sagittal plane (Hase and Stein
 * 1999).
 */
export const WALK_STEP_FOOT_TURNED_SHARE: number = 1.37 / 10.37;
