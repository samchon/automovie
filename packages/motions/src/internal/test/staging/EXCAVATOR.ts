/**
 * The bars of an excavator of the 30 t class, metres. `ahead` and `height` place the pivot
 * of the boom before the axis of the swing and above the ground.
 *
 * @reference [arXiv:2609.16696](https://arxiv.org/abs/2609.16696): equations 1 to 4, link lengths of the 30 t class excavator (all but `height`, which is test data).
 */
export const EXCAVATOR = { ahead: 0.12, height: 1.9, boom: 6.245, stick: 3.113, bucket: 1.91 } as const;
