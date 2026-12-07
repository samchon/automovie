import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { IClimbStairsPrintsPrints } from "./IClimbStairsPrintsPrints";
import type {
  IHumanFramePrepared,
} from "./IHumanFramePrepared";
import type { IFoot } from "./prepare-climb-stairs-prints/IFoot";
import { prepareFoot } from "./prepare-climb-stairs-prints/prepareFoot";

/**
 * Prepare the footprints.
 * Parameter body: The canonical motion body.
 * Parameter entered: The entry's foot placements, the floor's footprints.
 * Parameter flats: The settled stance's flat foot placements.
 * Parameter stairs: The flight.
 * Parameter framed: The flight's frame.
 * Parameter sign: 1 up the flight, -1 down it.
 * Parameter margin: The least distance of a sole from a nosing, metres.
 * Returns: The footprints.
 */
export function prepareClimbStairsPrints(
  body: IAutoMovieMotionHumanBody,
  entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  flats: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  stairs: IAutoMovieMotionHumanClimbStairsFlight.IFlight,
  framed: IHumanFramePrepared,
  sign: number,
  margin: number,
): IClimbStairsPrintsPrints {
  function foot(
    side: AutoMovieHumanSide,
    entry: IAutoMovieMotionHumanFoot.IPlacement,
    flat: IAutoMovieMotionHumanFoot.IPlacement,
  ): IFoot {
    return prepareFoot(body, side, entry, flat, stairs, framed, sign, margin);
  }
  const left: IFoot = foot("left", entered.left, flats.left);
  const right: IFoot = foot("right", entered.right, flats.right);
  return {
    goals: { left: left.goal, right: right.goal },
    soles: { left: left.sole, right: right.sole },
    print: { left: left.print, right: right.print },
    required: { left: left.required, right: right.required },
  };
}
