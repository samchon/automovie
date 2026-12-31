import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFrameBound } from "./IFrameBound";

/**
 * Bound a frame that moves inside another one.
 *
 * At a lever `r` that slides by `v` in a carrier which turns by `w`, a point has the speed `w x r + v` beside that
 * of the carrier, and the acceleration `w' x r + w x (w x r) + 2 w x v + v'`. The turning speeds add up, and
 * their rate gains `w` times the turning inside.
 */
export function carryBound(carrier: IFrameBound, own: IFrameBound): IFrameBound {
  const { turning, twist } = carrier;
  const swing: number = upperProduct(turning, own.reach);
  return {
    reach: upperSum(carrier.reach, own.reach),
    speed: upperSum(upperSum(carrier.speed, swing), own.speed),
    turning: upperSum(turning, own.turning),
    acceleration: upperSum(
      upperSum(upperSum(carrier.acceleration, own.acceleration), upperProduct(twist, own.reach)),
      upperProduct(turning, upperSum(swing, 2 * own.speed)),
    ),
    twist: upperSum(upperSum(twist, own.twist), upperProduct(turning, own.turning)),
  };
}
