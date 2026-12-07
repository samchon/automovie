import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanWalkPrint } from "../../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";
import type { IHumanWalkFootKey } from "../IHumanWalkFootKey";
import { WALK_NATIVE_SWING_LIFT } from "../WALK_NATIVE_SWING_LIFT";
import { prepareTurnedWalkFootRotation as prepareTurned } from "../prepareTurnedWalkFootRotation";
import { CLEARING } from "./CLEARING";

/**
 * The foot at the middle of its swing, between its two prints and lifted.
 */
export function prepareSwung(
  body: IAutoMovieMotionHumanBody,
): (from: IHumanWalkPrint, to: IHumanWalkStep) => IHumanWalkFootKey {
  const lift: IAutoMovieVector3 = {
    x: 0,
    y: WALK_NATIVE_SWING_LIFT * body.measure.hipHeight,
    z: 0,
  };
  return (from, to) => ({
    type: "pass",
    time: (to.lifts + to.lands) / 2,
    ankle: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(from.ankle, to.ankle),
        0.5,
      ),
      lift,
    ),
    rotation: AutoMovieEngineQuaternion.prepareSlerp(
      prepareTurned(from)(CLEARING),
      prepareTurned(to)(CLEARING),
    )(0.5),
    toes: 0,
  });
}
