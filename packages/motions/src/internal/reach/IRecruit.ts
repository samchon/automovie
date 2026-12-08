/**
 * A rung's recruitment of the trunk: how deep (metres) or how far (degrees,
 * toward the left positive), from which instant, over which ramps.
 */
export interface IRecruit {
  amount: number;
  from: string;
  rise: number;
  fall: number;
}
