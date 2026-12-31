import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IJointDrive } from "./IJointDrive";
import type { ILooseDrive } from "./ILooseDrive";

/** Read what a drive asks at the end of a step, or `null` when it does not act then. */
export function readDrive(
  { during, wanted: curve, unit, raising, lowering, yields }: ILooseDrive,
  second: number,
): IJointDrive | null {
  if (second < during.start || second > during.end) return null;
  const [value, rate]: readonly Float64Array[] = [
    new Float64Array(1),
    new Float64Array(1),
  ];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", value, rate);
  return {
    wanted: unit * value[0],
    rate: unit * rate[0],
    raising,
    lowering,
    yields,
  };
}
