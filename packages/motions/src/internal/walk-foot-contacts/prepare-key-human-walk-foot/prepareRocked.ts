import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanWalkPrint } from "../../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkFootKey } from "../IHumanWalkFootKey";
import { levelWalkFootPitch as levelPitch } from "../levelWalkFootPitch";
import { prepareTurnedWalkFootRotation as prepareTurned } from "../prepareTurnedWalkFootRotation";

/**
 * The foot pitched about a point of it, which stays where the flat foot put it;
 * the toes keep the ground as the heel rises.
 */
export function prepareRocked(
  offset: IAutoMovieVector3,
): (
  pitch: number,
) => (print: IHumanWalkPrint, time: number) => IHumanWalkFootKey {
  return (pitch: number) => {
    const toes: number = Math.max(0, pitch);
    return (print, time) => {
      const rotation: IAutoMovieQuaternion = prepareTurned(print)(pitch);
      return {
        type: "pass",
        time,
        ankle: AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            print.ankle,
            AutoMovieEngineQuaternion.rotateVector(
              print.rotation ?? levelPitch(print.yaw, 0),
              offset,
            ),
          ),
          AutoMovieEngineQuaternion.rotateVector(rotation, offset),
        ),
        rotation,
        toes,
      };
    };
  };
}
