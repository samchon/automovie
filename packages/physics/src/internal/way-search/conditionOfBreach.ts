import type { IClearanceEnd } from "../clearance/IClearanceEnd";
import type { IWayBreach } from "./IWayBreach";
import type { IWayCondition } from "./IWayCondition";
import type { IWayCurve } from "./IWayCurve";
import type { IWaySearch } from "./IWaySearch";
import { askedBeyond } from "./askedBeyond";
import { placeWay } from "./placeWay";
import { readDeparture } from "./readDeparture";
import { readLeans } from "./readLeans";
import { readWayPair } from "./readWayPair";

/**
 * Say which departure takes a pair out of its breach, as far as its distance changes
 * evenly with it.
 *
 * It asks for half of the asked length more, so that a curved distance does not end
 * just short of it.
 *
 * @returns `null` when no freedom changes the distance.
 */
export function conditionOfBreach(
  search: IWaySearch,
  curve: IWayCurve,
  { index, share }: IWayBreach,
): IWayCondition | null {
  const departures: Float64Array = readDeparture(curve, share);
  if (!placeWay(search, share, departures)) return null;
  const asked: number = askedBeyond(search, search.pairs[index]!, share);
  const { near, far, normal }: IClearanceEnd = readWayPair(
    search,
    search.pairs[index]!,
    asked,
  );
  const { pointA, pointB } = search.work.best;
  const leans: Float64Array = readLeans(
    search,
    index,
    share,
    departures,
    { ...pointA },
    { ...pointB },
  );
  const slope: Float64Array = search.ease.map(
    (_, k) => normal[0]! * leans[3 * k]! + normal[1]! * leans[3 * k + 1]! + normal[2]! * leans[3 * k + 2]!,
  );
  if (slope.every((value) => value === 0)) return null;
  // A depth that is there leads out. One that is only not passed counts where no other is.
  const present: number = far < asked ? far : near;
  return {
    share,
    slope,
    least: slope.reduce((sum, value, k) => sum + value * departures[k]!, 0) - present + 1.5 * asked,
  };
}
