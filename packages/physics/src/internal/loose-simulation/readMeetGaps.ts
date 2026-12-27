import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseMeet } from "./ILooseMeet";
import { readGaps } from "./readGaps";

/**
 * Read how far solids of rigid bodies are from other solids, without the points at which they lie on each other.
 *
 * @param poses Where everything is that has a distance, from {@link placeLooseLinks}.
 * @param near Metres beyond which a pair is left out. Absent, all are read.
 * @returns The pairs whose distance can be read.
 */
export function readMeetGaps(
  one: ILooseCase,
  meets: readonly ILooseMeet[],
  poses: Float64Array,
  near?: number,
): readonly ILooseGap[] {
  const { links } = one;
  if (!links || meets.length === 0) return [];
  const read = readGaps(one, {
    bodies: links,
    places: poses,
    ...(near === undefined ? {} : { near }),
    pairs: meets.map(({ a, b }) => ({ type: "apart", a, b, gap: 0 })),
  });
  const found: ILooseGap[] = [];
  for (let index: number = 0; index < meets.length; ++index) {
    const reading = read[index]!;
    if (
      reading.distance === Infinity ||
      (near !== undefined &&
      reading.distance >= near)
    )
      continue;
    found.push({ meet: meets[index]!, gap: reading.distance, reading });
  }
  return found;
}
