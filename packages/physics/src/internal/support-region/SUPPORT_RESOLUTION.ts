/**
 * Half the digits of binary64, as a share of the weight or of the extent of the
 * contacts.
 *
 * A pivot below it would leave the result fewer correct digits than that, and a
 * direction of a round cone is stationary to it. HiGHS refuses pivots below
 * 1e-9 to 1e-7 for the same reason (`HEkkPrimal::chooseRow`).
 */
export const SUPPORT_RESOLUTION: number = Math.sqrt(Number.EPSILON);
