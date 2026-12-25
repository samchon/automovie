/**
 * Metres that any point of a delivered subject may lie from its source.
 *
 * Half a millimetre is chosen, not derived. In a picture of 1,080 lines it is
 * less than one pixel where the frame shows more than 0.54 m of height at the
 * subject, and more than one in a closer view.
 */
export const EXPORT_BOUND: number = 0.0005;
