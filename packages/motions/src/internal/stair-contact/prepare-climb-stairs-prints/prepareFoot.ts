import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { prepareHumanLegPlacement } from "../../leg-placement/prepareHumanLegPlacement";
import type { IClimbStairsPrintsPrint } from "../IClimbStairsPrintsPrint";
import type { IHumanFramePrepared } from "../IHumanFramePrepared";
import { prepareClimbStairsPrintsHeelOnTread } from "../prepareClimbStairsPrintsHeelOnTread";
import type { IFoot } from "./IFoot";

/**
 * Prepare one foot's footprints.
 */
export function prepareFoot(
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
