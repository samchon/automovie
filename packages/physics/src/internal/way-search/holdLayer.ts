import type { IWayCondition } from "./IWayCondition";
import type { IWayLayer } from "./IWayLayer";
import type { IWaySearch } from "./IWaySearch";
import { placeSitePoints } from "./placeSitePoints";
import { placeWay } from "./placeWay";
import { readLeans } from "./readLeans";
import { siteSlopes } from "./siteSlopes";

/** Keep the departures of a site within some metres of those at a layer, as far as they change evenly with the freedoms. */
export function holdLayer(
  search: IWaySearch,
  { site, pose }: IWayLayer,
  stray: number,
): readonly IWayCondition[] {
  const { index, share } = site;
  if (!placeWay(search, share, pose)) return [];
  const placed: Float64Array = placeSitePoints(search, site);
  const leans: Float64Array = readLeans(
    search,
    index,
    share,
    pose,
    { x: placed[0]!, y: placed[1]!, z: placed[2]! },
    { x: placed[3]!, y: placed[4]!, z: placed[5]! },
  );
  return siteSlopes(site, leans).flatMap((slope): readonly IWayCondition[] => {
    const there: number = slope.reduce(
      (sum, value, k) => sum + value * pose[k]!,
      0,
    );
    return [
      { share, slope, least: there - stray },
      { share, slope: slope.map((value) => -value), least: -there - stray },
    ];
  });
}
