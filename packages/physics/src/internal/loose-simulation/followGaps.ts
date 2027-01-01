import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import { FOLLOWED } from "./FOLLOWED";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseSearch } from "./ILooseSearch";
import { followSearch } from "./followSearch";
import { readMeetGaps } from "./readMeetGaps";

/**
 * Read how far solids of rigid bodies are from other solids at the begin of a step, and search only for pairs
 * that moved since they were searched.
 *
 * @param searched What was found of each pair. It is brought up to date.
 * @param near Metres beyond which a pair is left out.
 */
export function followGaps(
  one: ILooseCase,
  searched: Map<ILooseMeet, ILooseSearch>,
  meets: readonly ILooseMeet[],
  poses: Float64Array,
  near: number,
): readonly ILooseGap[] {
  const found: Map<ILooseMeet, ILooseGap> = new Map();
  const again: ILooseMeet[] = [];
  for (const meet of meets) {
    const search: ILooseSearch | undefined = searched.get(meet);
    const followed = search && followSearch(one, search, poses, false);
    if (!followed || followed.moved > FOLLOWED * one.distance) again.push(meet);
    else if (followed.gap < near || lowerSum(search!.found.reading.near, -followed.moved) < near)
      found.set(meet, {
        ...search!.found,
        gap: followed.gap,
        lower: lowerSum(search!.found.reading.near, -followed.moved),
        upper: upperSum(search!.found.reading.far, followed.moved),
      });
  }
  for (const gap of readMeetGaps(one, again, poses, near)) {
    found.set(gap.meet, gap);
    searched.set(gap.meet, { found: gap, poses, near: null });
  }
  return meets.flatMap((meet) => found.get(meet) ?? []);
}
