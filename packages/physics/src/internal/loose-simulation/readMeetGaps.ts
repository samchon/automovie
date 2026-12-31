import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseTrees } from "./ILooseTrees";
import { readGaps } from "./readGaps";

/**
 * Read how far solids of rigid bodies are from other solids, without the points at which they lie on each other.
 *
 * @param poses Where everything is that has a distance, from {@link placeLooseLinks}.
 * @param near Metres beyond which a pair is left out. Absent, all are read.
 * @returns The pairs whose distance can be read.
 */
export function readMeetGaps(
  one: Pick<ILooseCase, "links" | "trees" | "clearance" | "report" | "work" | "storage">,
  meets: readonly ILooseMeet[],
  poses: Float64Array,
  near?: number,
): readonly ILooseGap[] {
  const { links, clearance, trees } = one;
  if (!links || meets.length === 0) return [];
  one.work?.debit("operations", meets.length);
  // Only threshold queries use this store. Trial positions in the strike
  // search must not evict a stationary pair. The reader owns the geometry.
  const width: number = links.links.length;
  const cache: ILooseTrees["rigidGaps"] = trees && clearance && near !== undefined && near >= 0 && poses.length >= 7 * width
    ? (trees.rigidGaps ??= new Map())
    : undefined;
  // Keep the usual single batch and no index table when every pair moved.
  let saved: (ILooseGap["reading"] | undefined)[] | undefined;
  let indices: number[] | undefined;
  const pairs: { type: "apart"; a: number; b: number; gap: number }[] = [];
  for (let index: number = 0; index < meets.length; ++index) {
    const { a, b } = meets[index]!;
    const previous = cache?.get(a * width + b);
    if (previous && previous.reader === clearance && Object.is(previous.near, near) &&
      unchanged(previous.poses, poses, a, b, one.work)) {
      if (!saved) {
        saved = [];
        indices = pairs.map((_, i) => i);
      }
      saved[index] = previous.reading;
      continue;
    }
    indices?.push(index);
    pairs.push({ type: "apart", a, b, gap: 0 });
  }
  const read = pairs.length === 0 ? [] : readGaps(one, {
    bodies: links,
    places: poses,
    ...(near === undefined ? {} : { near }),
    pairs,
  }, indices);
  const found: ILooseGap[] = [];
  let next: number = 0;
  for (let index: number = 0; index < meets.length; ++index) {
    const meet = meets[index]!;
    const previous = saved?.[index];
    const reading = previous ?? read[next++]!;
    if (cache && !previous && reading.exact && Math.abs(reading.distance) < Infinity) {
      const { a, b } = meet;
      const key: number = a * width + b;
      const retained = cache.get(key)?.poses;
      if (!retained) one.storage?.doubles(14);
      const copy = retained ?? new Float64Array(14);
      one.work?.debit("traversed", 2 * copy.byteLength);
      for (let i: number = 0; i < 7; ++i) {
        copy[i] = poses[7 * a + i];
        copy[7 + i] = poses[7 * b + i];
      }
      cache.set(key, { reader: clearance!, poses: copy, near: near!, reading });
    }
    if (reading.distance === Infinity || (near !== undefined && reading.near >= near)) continue;
    found.push({ meet, gap: reading.distance, reading });
  }
  return found;
}

/** Compare both complete transforms, even when the caller rewrites the same array. */
function unchanged(copy: Float64Array, poses: Float64Array, a: number, b: number, work: ILooseCase["work"]): boolean {
  for (let i: number = 0; i < 7; ++i) {
    work?.debit("traversed", 2 * Float64Array.BYTES_PER_ELEMENT);
    if (!Object.is(copy[i], poses[7 * a + i])) return false;
    work?.debit("traversed", 2 * Float64Array.BYTES_PER_ELEMENT);
    if (!Object.is(copy[7 + i], poses[7 * b + i])) return false;
  }
  return true;
}
