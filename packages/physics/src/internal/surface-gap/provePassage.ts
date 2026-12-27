import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { boundGapRounding } from "./boundGapRounding";
import { isUnbent } from "./isUnbent";
import { proveBendingPassage } from "./proveBendingPassage";
import { proveTurningPassage } from "./proveTurningPassage";
import { readGapWay } from "./readGapWay";

/** Prove that two surfaces do not meet on their ways, by the motion that each of them has. */
export function provePassage({
  a,
  b,
  tolerance,
}: AutoMoviePhysicsSurfaceGap.ITravel): boolean {
  const ways: readonly (readonly [ICrossingSlot, ICrossingSlot])[] = [readGapWay(a), readGapWay(b)];
  if (ways.some(([from]): boolean => from.shape.stated.indices.length === 0)) return true;
  if (ways.some(([from, to]): boolean => from.shape !== to.shape)) return false;
  let unsure: number = 0;
  for (const [from, to] of ways)
    unsure +=
      Math.max(from.error, to.error) +
      Math.max(
        boundGapRounding(from.extent, from.place),
        boundGapRounding(to.extent, to.place),
      );
  return ways.every((way): boolean => way.every(isUnbent))
    ? proveTurningPassage(ways, unsure, tolerance)
    : proveBendingPassage(ways, unsure);
}
