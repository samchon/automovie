import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { IGapWay } from "./IGapWay";
import { boundTurningMeeting } from "./boundTurningMeeting";
import { proveBendingPassage } from "./proveBendingPassage";

/** Bound when two surfaces may meet on their ways, by the motion that each of them has. */
export function boundGapMeeting({
  a,
  b,
  tolerance,
}: AutoMoviePhysicsSurfaceGap.ITravel): AutoMoviePhysicsSurfaceGap.IMeeting | null {
  const one: IGapWay = a as IGapWay;
  const other: IGapWay = b as IGapWay;
  const ways: readonly IGapWay[] = [one, other];
  if (ways.some(({ slots }): boolean => slots[0].shape.stated.indices.length === 0)) return null;
  if (ways.some(({ slots }): boolean => slots[0].shape !== slots[1].shape))
    return { from: 0, to: 1 };
  if (one.unbent && other.unbent) return boundTurningMeeting(one, other, tolerance);
  return proveBendingPassage(one, other) ? null : { from: 0, to: 1 };
}
