/**
 * Fixed 60 Hz film-frame step ceiling (`1/60 s`, fixed film seconds) used as
 * the maximum external-force integration and contact-sweep step when no closed
 * form spans the whole interval. Does not rescale under arbitrary time units.
 */
export const PICTURE: number = 1 / 60;
