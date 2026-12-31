import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameCalculus } from "./IFrameCalculus";
import { boundMove } from "./boundMove";
import { carryBound } from "./carryBound";
import { restBound } from "./restBound";

/** Bounds frames up to their second rates. */
export const FRAME_BOUNDS: IFrameCalculus<IFrameBound> = {
  move: boundMove,
  stay: restBound,
  carry: carryBound,
  // The way between both origins slides by both speeds, and turns against the axes from which it is seen.
  relate: (own, seen) =>
    carryBound(
      { ...seen, reach: 0, speed: 0, acceleration: 0 },
      {
        reach: upperSum(own.reach, seen.reach),
        speed: upperSum(own.speed, seen.speed),
        turning: own.turning,
        acceleration: upperSum(own.acceleration, seen.acceleration),
        twist: own.twist,
      },
    ),
  align: (place, attitude) => ({
    ...place,
    turning: attitude?.turning ?? Infinity,
    twist: attitude?.twist ?? Infinity,
  }),
  mean: (members, shares) => {
    const mean = (key: "reach" | "speed" | "acceleration"): number =>
      members.reduce((sum, own, member) => upperSum(sum, upperProduct(shares[member]!, own[key])), 0);
    return { reach: mean("reach"), speed: mean("speed"), acceleration: mean("acceleration"), turning: 0, twist: 0 };
  },
};
