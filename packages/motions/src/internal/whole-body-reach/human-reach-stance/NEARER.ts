import { BEND_LOWER_REACH } from "../../arm-placement/BEND_LOWER_REACH";

/**
 * The shares of the arm's length the stance's lowering asks the shoulder to
 * come within of the farthest stop, in turn: the arm's own length, then the
 * bend law's reach (`BEND_LOWER_REACH`, where people reaching as they like
 * lean the trunk in), the two reaches a pick up's lift is carried at
 * (`pickUpLift.raise`).
 */
export const NEARER: readonly number[] = [1, BEND_LOWER_REACH];
