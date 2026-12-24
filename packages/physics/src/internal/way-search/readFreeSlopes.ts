import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { leanAlong } from "./leanAlong";
import { placeSitePoints } from "./placeSitePoints";
import { placeWay } from "./placeWay";
import { readLeans } from "./readLeans";
import { readWayPair } from "./readWayPair";
import { siteSlopes } from "./siteSlopes";

/**
 * Find departures that leave both shifts of a site as they are and still move something.
 *
 * The first one leads apart the pair that stands in the way when the points of the site
 * are past each other, such as a turn of a chain whose end stays where it is. The second
 * one takes the points of the site forward or back along their motion. Of each, what the
 * shifts and the one before it hold already is taken out, by the costs of the freedoms.
 *
 * @param other Place of the pair that is left in the way.
 * @returns Up to two, each in metres for each radian or metre of a freedom.
 */
export function readFreeSlopes(
  search: IWaySearch,
  site: IWaySite,
  other: number,
): readonly Float64Array[] {
  const { ease, pairs, work } = search;
  const { index, share, directions: [first, second] } = site;
  const none: Float64Array = new Float64Array(ease.length);
  if (!placeWay(search, share, none)) return [];
  const placed: Float64Array = placeSitePoints(search, site);
  const leans: Float64Array = readLeans(
    search,
    index,
    share,
    none,
    { x: placed[0]!, y: placed[1]!, z: placed[2]! },
    { x: placed[3]!, y: placed[4]!, z: placed[5]! },
  );
  const held: Float64Array[] = [];
  for (const slope of siteSlopes({ ...site, free: null }, leans))
    takeFree(slope);

  const wanted: Float64Array[] = [];
  if (other !== index) {
    const { normal } = readWayPair(search, pairs[other]!, Infinity);
    const { pointA, pointB } = work.best;
    wanted.push(
      leanAlong(
        readLeans(search, other, share, none, { ...pointA }, { ...pointB }),
        normal,
      ),
    );
  }
  wanted.push(
    leanAlong(
      leans,
      Float64Array.of(
        first[1]! * second[2]! - first[2]! * second[1]!,
        first[2]! * second[0]! - first[0]! * second[2]!,
        first[0]! * second[1]! - first[1]! * second[0]!,
      ),
    ),
  );
  return wanted.map(takeFree).filter((slope) => slope !== null);

  /** Take out what is held already, and hold the rest at the strength of the whole. */
  function takeFree(slope: Float64Array): Float64Array | null {
    const whole: number = weigh(slope, slope);
    const left: Float64Array = held.reduce((rest, one) => {
      const part: number = weigh(rest, one) / weigh(one, one);
      return rest.map((value, k) => value - part * one[k]!);
    }, slope);
    const rest: number = weigh(left, left);
    if (rest <= INDEPENDENT * whole) return null;
    held.push(left);
    return left.map((value) => value * Math.sqrt(whole / rest));
  }

  function weigh(a: Float64Array, b: Float64Array): number {
    return a.reduce((sum, value, k) => sum + value * b[k]! * ease[k]!, 0);
  }
}

/** Squared share of a departure that must be left beside the others, or it is one of them. */
const INDEPENDENT: number = 1e-4;
