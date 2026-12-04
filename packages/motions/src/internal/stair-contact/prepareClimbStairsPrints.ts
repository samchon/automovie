import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanFramePrepared,
} from "../../posture/internal/IHumanFramePrepared";
import {
  prepareHumanFootPoint,
} from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanLegPlacement } from "../../compose/internal/prepareHumanLegPlacement";
import type { IClimbStairsPrintsPrint } from "./IClimbStairsPrintsPrint";
import type { IClimbStairsPrintsPrints } from "./IClimbStairsPrintsPrints";
import { prepareClimbStairsPrintsHeelOnTread } from "./prepareClimbStairsPrintsHeelOnTread";

/*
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

/*
 * One foot's share of the prepared footprints.
 */
interface IFoot {
  goal: IClimbStairsPrintsPrints["goals"]["left"];
  sole: IAutoMovieMotionHumanClearance.IPoint[];
  print: IClimbStairsPrintsPrints["print"]["left"];
  required: IClimbStairsPrintsPrints["required"]["left"];
}

/*
 * Prepare one foot's footprints.
 */
function prepareFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  entered: IAutoMovieMotionHumanFoot.IPlacement,
  flat: IAutoMovieMotionHumanFoot.IPlacement,
  stairs: IAutoMovieMotionHumanClimbStairsFlight.IFlight,
  framed: IHumanFramePrepared,
  sign: number,
  margin: number,
): IFoot {
  const ankle: IAutoMovieVector3 = flat.ankle;
  const local: IAutoMovieVector3 = framed.local(ankle);
  // The sole's heel, ball and toe about the ankle of a flat foot, along
  // the flight and in height.
  function soleOf(
    point: "heel" | "ball" | "toe",
  ): IAutoMovieMotionHumanClearance.IPoint {
    const at: IAutoMovieVector3 = prepareHumanFootPoint(body, side, point)()(
      flat,
    );
    return { z: framed.local(at).z - local.z, y: at.y - ankle.y };
  }
  const heel: IAutoMovieMotionHumanClearance.IPoint = soleOf("heel");
  const ball: IAutoMovieMotionHumanClearance.IPoint = soleOf("ball");
  const toe: IAutoMovieMotionHumanClearance.IPoint = soleOf("toe");
  const heelOn: (level: number) => number = prepareClimbStairsPrintsHeelOnTread(
    stairs,
    toe.z - heel.z,
    margin,
    sign,
  );
  return {
    goal: prepareHumanLegPlacement(body, side, flat.rotation),
    sole: [heel, ball, toe],
    print: (level: number): IClimbStairsPrintsPrint =>
      level === 0
        ? { placement: entered, level: 0 }
        : {
            placement: {
              ankle: framed.point({
                x: local.x,
                y: ankle.y + sign * level * stairs.riser,
                z: heelOn(level) - heel.z,
              }),
              rotation: flat.rotation,
            },
            level,
          },
    required:
      (profile: (z: number) => number): ((z: number) => number) =>
      (z: number): number =>
        Math.max(
          profile(z + heel.z) - heel.y,
          profile(z + ball.z) - ball.y,
          profile(z + toe.z) - toe.y,
        ),
  };
}
