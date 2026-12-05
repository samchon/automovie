/**
 * The bench's pelvis inclination forward and its added spine flexion, degrees
 * (provisional: the guideline's figure shows a trunk inclined forward over
 * the handles).
 */
export const HUMAN_MOUNTED_SEATS_BENCH: Readonly<IBENCHItem> = {
  pitch: 45,
  spine: 20,
};

/**
 * The record of `IBENCHItem`'s site.
 */
type IBENCHItem = { pitch: number; spine: number };
