/**
 * A reach's lowering with an inclined trunk: how deep the hips sink, metres,
 * and how far the trunk inclines, degrees, from which instant, over which
 * ramps.
 */
export interface IPitchedLower {
  drop: number;
  pitch: number;
  from: string;
  rise: number;
  fall: number;
}
