/**
 * Metres that a held or reached place may miss its target.
 *
 * The staging meets a place to a millimetre or the compiler reports it, so
 * this bound judges the reader of the motion: a place that is read in a wrong
 * frame or at a wrong moment is centimetres away.
 */
export const SDK_MISS: number = 0.005;
