import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanMountFoot } from "./IHumanMountFoot";
import { prepareHumanMountFlightTravel } from "./prepareHumanMountFlightTravel";

/**
 * A foot a share of the way between two placements: the ankle on the straight
 * line between them, or on the curve through `over` at its middle, raised by
 * `lift sin(pi share)`; the knee's aim and the heading go the same share.
 * Along the floor the ankle runs the cycloid's share `s - sin(2 pi s) / (2
 * pi)`, whose rate and acceleration vanish at both ends, so the foot rises
 * off its place before it travels and comes down onto the next before it
 * stops (the cycloid foot trajectory of Sakakibara, Kan, Hosoda, Hattori and
 * Fujie 1990, "Foot trajectory for a quadruped walking machine", IEEE IROS,
 * pp. 315-322): a sole still on the floor as the swing begins is lifted, not
 * dragged along it.
 * Parameter from: Where it leaves.
 * Parameter to: Where it arrives.
 * Parameter lift: The clearance at the middle, metres.
 * Parameter over: A point the ankle passes at the middle, as a leg swung over a
 * saddle passes above it.
 * Returns: The placement at a share, 0 at `from` to 1 at `to`.
 */
export function prepareHumanMountBetween(
  from: IHumanMountFoot,
  to: IHumanMountFoot,
  lift: number,
  over?: IAutoMovieVector3,
): (ratio: number) => IHumanMountFoot {
  const travel = prepareHumanMountFlightTravel(from, to, lift, over);
  const bend = AutoMovieEngineVector3.prepareLerp(from.bend, to.bend);
  return (ratio: number): IHumanMountFoot => {
    const s: number = Math.min(1, Math.max(0, ratio));
    const { ankle, yaw } = travel(s);
    return { ankle, bend: bend(s), yaw };
  };
}
