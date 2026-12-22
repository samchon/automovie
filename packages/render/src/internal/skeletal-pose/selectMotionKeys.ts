/**
 * Replace a motion's solved values by keys whose straight lines stay near them.
 *
 * Reading a pose is cheap and solving its value is not, so the poses choose
 * where to solve first: where the motion turns, at the pose farthest from the
 * line between the poses of a span's ends, and at the span's quarters. The
 * worst miss becomes a key and both halves are judged again (Douglas and
 * Peucker 1973, "Algorithms for the reduction of the number of points required
 * to represent a digitized line").
 *
 * A value can leave the line between two solved ones, as a contact does that
 * closes or opens there. The value changes its direction then, so the solved
 * values around the gap bend. A continuous value whose direction changes once
 * inside a gap leaves the gap's own line by at most half of that bend. Where
 * the bound and the misses at the gap's ends exceed the tolerance together,
 * the gap's middle is solved, down to `FINEST` of a pose step. An event that
 * begins and ends inside one gap bends nothing and stays unseen.
 *
 * A span whose poses never change is not solved.
 *
 * @param poses One list of numbers per pose, all of one length, in even steps.
 * @param solve The value at a pose, or at a fraction of the way to the next.
 * @param miss How far a value lies from the line between two others.
 * @param tolerance The largest miss that needs no key.
 * @returns The poses that hold keys, increasing, and their values.
 */
export function selectMotionKeys<T>(
  poses: readonly Float64Array[],
  solve: (pose: number) => T,
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
): { readonly pose: number; readonly value: T }[] {
  const last: number = poses.length - 1;
  const values: Map<number, T> = new Map();
  /** The solved poses, increasing. */
  const solved: number[] = [];
  const keys: Set<number> = new Set([0, last]);
  look(0);
  look(last);
  const open: [number, number][] = last === 0 ? [] : [[0, last]];
  for (let span = open.pop(); span !== undefined; span = open.pop()) {
    const [from, to] = span;
    const key: number | null = judge(from, to);
    if (key === null) continue;
    keys.add(key);
    open.push([key, to], [from, key]);
  }
  return [...keys]
    .sort((a: number, b: number): number => a - b)
    .map((pose: number) => ({ pose, value: values.get(pose)! }));

  /** The pose that splits a span, null when its line stays near every value. */
  function judge(from: number, to: number): number | null {
    if (to - from >= 2) {
      const turning: number | null = farthest(from, to);
      if (turning === null) return null;
      look(turning);
      for (let k: number = 1; k < 4; ++k)
        look(from + Math.round((k * (to - from)) / 4));
    }
    const off = (pose: number): number =>
      pose === from || pose === to
        ? 0
        : miss(
            values.get(from)!,
            values.get(to)!,
            (pose - from) / (to - from),
            values.get(pose)!,
          );
    const misses: Map<number, number> = new Map();
    for (;;) {
      const low: number = solved.indexOf(from);
      const high: number = solved.indexOf(to);
      let worst: number = tolerance;
      let found: number | null = null;
      for (let i: number = low; i <= high; ++i) {
        const pose: number = solved[i]!;
        if (!misses.has(pose)) misses.set(pose, off(pose));
        if (misses.get(pose)! <= worst) continue;
        worst = misses.get(pose)!;
        found = pose;
      }
      if (found !== null) return found;
      let gap: number | null = null;
      for (let i: number = low; i < high; ++i) {
        const a: number = solved[i]!;
        const b: number = solved[i + 1]!;
        if (b - a <= FINEST) continue;
        const bound: number =
          Math.max(misses.get(a)!, misses.get(b)!) +
          Math.max(bend(i, b - a), bend(i + 1, b - a)) / 2;
        if (bound <= worst) continue;
        worst = bound;
        gap = (a + b) / 2;
      }
      if (gap === null) return null;
      look(gap);
    }
  }

  /** How far a value turns from its direction at a solved pose, over a width. */
  function bend(at: number, width: number): number {
    const before: number | undefined = solved[at - 1];
    const pose: number = solved[at]!;
    const after: number | undefined = solved[at + 1];
    if (before === undefined || after === undefined) return 0;
    const share: number = (pose - before) / (after - before);
    return (
      (width * miss(values.get(before)!, values.get(after)!, share, values.get(pose)!)) /
      (share * (after - pose))
    );
  }

  /** Solve a pose once. */
  function look(pose: number): void {
    if (values.has(pose)) return;
    values.set(pose, solve(pose));
    const next: number = solved.findIndex((one: number): boolean => one > pose);
    solved.splice(next === -1 ? solved.length : next, 0, pose);
  }

  /** The pose farthest from the line between two others, null if all are equal. */
  function farthest(from: number, to: number): number | null {
    const a: Float64Array = poses[Math.floor(from)]!;
    const b: Float64Array = poses[Math.ceil(to)]!;
    let held: boolean = true;
    let found: number = Math.floor((from + to) / 2);
    let most: number = 0;
    for (let i: number = 0; held && i < a.length; ++i) held = a[i] === b[i];
    for (let at: number = Math.floor(from) + 1; at < to; ++at) {
      const pose: Float64Array = poses[at]!;
      const share: number = (at - from) / (to - from);
      for (let i: number = 0; i < pose.length; ++i) {
        const off: number = Math.abs(pose[i]! - a[i]! - share * (b[i]! - a[i]!));
        if (off > most) {
          most = off;
          found = at;
        }
      }
    }
    return held && most === 0 ? null : found;
  }
}

/**
 * The narrowest gap that is solved again, in pose steps. A value that still
 * jumps there keeps a key on each side of the jump.
 */
const FINEST: number = 1 / 16;
