/**
 * One digit of a holding hand: its bone, the angles the posture shows it at and
 * the angles it closes to.
 */
export interface IFinger {
  bone: string;
  open: readonly [number, number, number];
  closed: readonly [number, number, number];
}
