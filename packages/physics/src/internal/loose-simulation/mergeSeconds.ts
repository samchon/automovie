/**
 * Merge ascending runs of seconds into one ascending list of the distinct seconds strictly between two
 * seconds.
 *
 * Neighboring runs are merged pair by pair until one is left, so that each second is read once for each
 * level and no list is sorted.
 *
 * @reference Knuth, The Art of Computer Programming, volume 3, section 5.4.1: merging of sorted runs.
 */
export function mergeSeconds(
  runs: readonly ArrayLike<number>[],
  start: number,
  end: number,
): number[] {
  let level: readonly ArrayLike<number>[] = runs;
  while (level.length > 1) {
    const next: ArrayLike<number>[] = [];
    for (let i: number = 0; i < level.length; i += 2)
      next.push(i + 1 < level.length ? mergeTwo(level[i]!, level[i + 1]!) : level[i]!);
    level = next;
  }
  const merged: number[] = [];
  const last: ArrayLike<number> | undefined = level[0];
  if (last === undefined) return merged;
  for (let i: number = 0; i < last.length; ++i) {
    const second: number = last[i]!;
    if (second <= start || second >= end) continue;
    if (merged.length === 0 || second !== merged[merged.length - 1]) merged.push(second);
  }
  return merged;
}

/** Merge two ascending runs. Equal seconds stay, and are dropped once at the end. */
function mergeTwo(a: ArrayLike<number>, b: ArrayLike<number>): number[] {
  const merged: number[] = new Array<number>(a.length + b.length);
  let i: number = 0;
  let j: number = 0;
  for (let at: number = 0; at < merged.length; ++at)
    merged[at] = j >= b.length || (i < a.length && a[i]! <= b[j]!) ? a[i++]! : b[j++]!;
  return merged;
}
