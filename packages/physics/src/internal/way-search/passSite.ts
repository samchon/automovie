import type { IWayBreach } from "./IWayBreach";
import type { IWayFound } from "./IWayFound";
import type { IWayMiss } from "./IWayMiss";
import type { IWayPass } from "./IWayPass";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { findSides } from "./findSides";
import { prepareWaySite } from "./prepareWaySite";
import { readFreeSlopes } from "./readFreeSlopes";

/**
 * Lead a movement past one breach by a shift alone, and where no side gives a way, by a
 * shift together with a free departure.
 *
 * What carries a part may have to turn while it is shifted, so that another part of it
 * passes too. That is looked at only where the shifts alone fail, because it costs as
 * much again.
 *
 * @param known The cheapest way so far.
 * @returns `null` when no freedom moves the two solids against each other.
 */
export function passSite(
  search: IWaySearch,
  breach: IWayBreach,
  known: IWayFound | null,
): IWayPass | null {
  const site: IWaySite | null = prepareWaySite(search, breach);
  if (site === null) return null;
  const start: IWayMiss = {
    index: breach.index,
    share: breach.share,
    missing: Infinity,
  };
  const { best, miss: left } = findSides(search, site, start, known);
  if (best !== null) return { site, frees: [], best, miss: left };
  const frees: readonly Float64Array[] = readFreeSlopes(
    search,
    site,
    (left ?? search.nearest ?? start).index,
  );
  let miss: IWayMiss | null = left;
  for (const free of frees) {
    const turned = findSides(search, { ...site, free }, start, null);
    if (
      miss !== null &&
      (turned.miss === null ||
      turned.miss.missing < miss.missing)
    )
      miss = turned.miss;
    if (turned.best !== null) return { site, frees, best: turned.best, miss };
  }
  return { site, frees, best: null, miss };
}
