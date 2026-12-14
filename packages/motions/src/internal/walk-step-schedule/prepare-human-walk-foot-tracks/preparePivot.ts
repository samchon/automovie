import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IWalkFootEnd } from "../../walk-foot-contacts/IWalkFootEnd";
import { prepareTurnedWalkFootRotation as prepareTurned } from "../../walk-foot-contacts/prepareTurnedWalkFootRotation";
import type { IHumanWalkPrint } from "../../walk-footprints/IHumanWalkPrint";

/** Rotate about a fixed sole socket, with counter-rotation at the toes. */
export function preparePivot(
  level: IWalkFootEnd,
  print: IHumanWalkPrint,
  offset: (toes: number) => IAutoMovieVector3,
  articulated: boolean,
): (pitch: number) => IWalkFootEnd {
  const turned: (pitch: number) => IAutoMovieQuaternion = prepareTurned(print);
  const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    level.ankle,
    AutoMovieCoreQuaternion.rotateVector(level.rotation, offset(0)),
  );
  return (pitch: number): IWalkFootEnd => {
    const rotation: IAutoMovieQuaternion = turned(pitch);
    const toes: number = articulated ? pitch : 0;
    return {
      ankle: AutoMovieCoreVector3.subtract(
        point,
        AutoMovieCoreQuaternion.rotateVector(rotation, offset(toes)),
      ),
      rotation,
      toes,
    };
  };
}
