/**
 * One kind's stroke on the region, in hand lengths: the lift off the region
 * along its normal and the travel along it.
 */
export interface IForm {
  lift: number;
  travel: number;
  still: boolean;
}
