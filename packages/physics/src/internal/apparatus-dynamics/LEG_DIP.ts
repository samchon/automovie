import type { ILegProfile } from "./ILegProfile";

/**
 * Straight legs that bend and straighten again, `64 s³ (1 - s)³`: the lowest
 * power that starts and ends without speed or acceleration.
 */
export const LEG_DIP: ILegProfile = {
  value: (share) => 64 * (share * (1 - share)) ** 3,
  rate: (share) => 192 * (share * (1 - share)) ** 2 * (1 - 2 * share),
  acceleration(share) {
    const both: number = share * (1 - share);
    return 384 * both * (1 - 5 * both);
  },
};
