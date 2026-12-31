import { FOLLOWED } from "./FOLLOWED";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseSearch } from "./ILooseSearch";
import type { ILooseSpot } from "./ILooseSpot";
import { followSearch } from "./followSearch";
import { readMeetGaps } from "./readMeetGaps";
import { readMeets } from "./readMeets";

/**
 * Read how solids of rigid bodies lie on other solids, and search only for pairs that moved since
 * they were searched.
 *
 * The points of a pair are found once and followed while both hardly move against each other. A pair
 * that is apart is followed as long as it cannot have come together. A measured layer, something that
 * is passed and the sides of an open surface are read anew.
 *
 * @param searched What was found of each pair. It is brought up to date.
 * @param poses Where everything is that has a distance, from {@link placeLooseLinks}.
 * @param spots What the pairs keep of the step before.
 */
export function followMeets(
  one: ILooseCase,
  searched: Map<ILooseMeet, ILooseSearch>,
  meets: readonly ILooseMeet[],
  poses: Float64Array,
  spots: readonly ILooseSpot[],
): readonly ILooseNear[] {
  const found: Map<ILooseMeet, ILooseNear> = new Map();
  const again: ILooseMeet[] = [];
  for (const meet of meets) {
    const search: ILooseSearch | undefined = canFollow(one, meet)
      ? searched.get(meet)
      : undefined;
    if (!search) {
      again.push(meet);
      continue;
    }
    search.near ??= readMeets(one, [search.found], search.poses, spots)[0]!;
    const { gap, moved, contacts } = followSearch(one, search, poses);
    if (moved > FOLLOWED * one.distance && moved >= search.found.reading.near)
      again.push(meet);
    else found.set(meet, { meet, gap, contacts, side: null });
  }
  const gaps: readonly ILooseGap[] = readMeetGaps(one, again, poses);
  for (const [index, near] of readMeets(one, gaps, poses, spots).entries()) {
    found.set(near.meet, near);
    if (canFollow(one, near.meet))
      searched.set(near.meet, { found: gaps[index]!, poses, near });
  }
  return meets.flatMap((meet) => found.get(meet) ?? []);
}

/** Whether the points of a pair stay the same while both hardly move. */
function canFollow(
  { solids }: ILooseCase,
  { a, b, rule }: ILooseMeet,
): boolean {
  return rule.kind !== "passes" &&
    rule.layers.length === 0 &&
    !solids[a]!.sheet &&
    !solids[b]!.sheet;
}
